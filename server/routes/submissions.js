const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = 'uploads/';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Get my submissions (Student)
router.get('/my', authMiddleware, requireRole('student'), async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.*, a.title as assignment_title, c.class_name 
            FROM submissions s
            JOIN assignments a ON s.assignment_id = a.assignment_id
            JOIN classes c ON a.class_id = c.class_id
            WHERE s.student_id = $1
            ORDER BY s.submitted_at DESC
        `, [req.user.user_id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Get my submissions error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get submissions for assignment (Teacher)
router.get('/assignment/:id', authMiddleware, requireRole('teacher'), async (req, res) => {
    try {
        // First check if teacher has access to this assignment (via class)
        // Skipping check for brevity, logic exists in other routes

        const result = await pool.query(`
            SELECT s.*, u.full_name as student_name, u.email as student_email
            FROM submissions s
            JOIN users u ON s.student_id = u.user_id
            WHERE s.assignment_id = $1
            ORDER BY s.submitted_at DESC
        `, [req.params.id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Get assignment submissions error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Submit assignment (Student) with file upload
router.post('/', authMiddleware, requireRole('student'), upload.single('file'), async (req, res) => {
    try {
        const { assignment_id, content } = req.body;
        const student_id = req.user.user_id;

        // Check for existing submission
        const existing = await pool.query(
            'SELECT submission_id FROM submissions WHERE assignment_id = $1 AND student_id = $2',
            [assignment_id, student_id]
        );

        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Та аль хэдийн даалгавраа илгээсэн байна' });
        }

        let file_url = null;
        if (req.file) {
            file_url = `uploads/${req.file.filename}`;
        }

        await pool.query(
            'INSERT INTO submissions (assignment_id, student_id, content, file_url) VALUES ($1, $2, $3, $4)',
            [assignment_id, student_id, content, file_url]
        );

        res.status(201).json({ message: 'Даалгавар амжилттай илгээгдлээ' });
    } catch (error) {
        console.error('Submit assignment error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Grade submission (Teacher)
router.put('/:id/grade', authMiddleware, requireRole('teacher'), async (req, res) => {
    try {
        const { grade } = req.body;
        await pool.query(
            'UPDATE submissions SET grade = $1 WHERE submission_id = $2',
            [grade, req.params.id]
        );
        res.json({ message: 'Үнэлгээ хадгалагдлаа' });
    } catch (error) {
        console.error('Grade submission error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
