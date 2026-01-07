const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'uploads/';
        // Ensure directory exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir);
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Create unique filename: timestamp-originalname
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Get materials for a class
router.get('/class/:classId', authMiddleware, async (req, res) => {
    try {
        const { classId } = req.params;
        const result = await pool.query(
            'SELECT * FROM materials WHERE class_id = $1 ORDER BY created_at DESC',
            [classId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get materials error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get single material
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM materials WHERE material_id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Материал олдсонгүй' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Get material error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Create material (Teacher only - for their own class)
// Use upload.single('file') to handle file upload
router.post('/', authMiddleware, requireRole('admin', 'teacher'), upload.single('file'), async (req, res) => {
    try {
        const { class_id, title } = req.body;
        // If file uploaded, use file path, else use content_url from body (for links)
        let content_url = req.body.content_url || '';
        if (req.file) {
            // Store relative path so frontend can access via /uploads/...
            content_url = `uploads/${req.file.filename}`;
        }

        // If teacher, verify they own this class or assigned to it
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                `SELECT 1 FROM classes c 
                 LEFT JOIN teacher_classes tc ON c.class_id = tc.class_id
                 WHERE c.class_id = $1 AND (c.teacher_id = $2 OR tc.teacher_id = $2)`,
                [class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ ангид материал оруулах эрхгүй' });
            }
        }

        const insertRes = await pool.query(
            'INSERT INTO materials (class_id, title, content_url) VALUES ($1, $2, $3)',
            [class_id, title, content_url]
        );
        const matRes = await pool.query('SELECT * FROM materials WHERE material_id = $1', [insertRes.lastID]);
        const result = { rows: [matRes.rows[0]] };

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Create material error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Update material
router.put('/:id', authMiddleware, requireRole('admin', 'teacher'), upload.single('file'), async (req, res) => {
    try {
        const { id } = req.params;
        const { title } = req.body;

        // Get material first
        const material = await pool.query('SELECT * FROM materials WHERE material_id = $1', [id]);
        if (material.rows.length === 0) {
            return res.status(404).json({ error: 'Материал олдсонгүй' });
        }

        // Determine new content_url
        let content_url = req.body.content_url || material.rows[0].content_url;
        if (req.file) {
            content_url = `uploads/${req.file.filename}`;
            // Optional: Delete old file if it was a local file
            // if (material.rows[0].content_url.startsWith('uploads/')) ...
        }

        // If teacher, verify they own this class or assigned to it
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                `SELECT 1 FROM classes c 
                 LEFT JOIN teacher_classes tc ON c.class_id = tc.class_id
                 WHERE c.class_id = $1 AND (c.teacher_id = $2 OR tc.teacher_id = $2)`,
                [material.rows[0].class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ материалыг засах эрхгүй' });
            }
        }

        await pool.query(
            'UPDATE materials SET title = $1, content_url = $2 WHERE material_id = $3',
            [title, content_url, id]
        );
        const matRes = await pool.query('SELECT * FROM materials WHERE material_id = $1', [id]);
        const result = { rows: [matRes.rows[0]] };

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Update material error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Delete material
router.delete('/:id', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { id } = req.params;

        // Get material first
        const material = await pool.query('SELECT * FROM materials WHERE material_id = $1', [id]);
        if (material.rows.length === 0) {
            return res.status(404).json({ error: 'Материал олдсонгүй' });
        }

        // If teacher, verify they own this class or assigned to it
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                `SELECT 1 FROM classes c 
                 LEFT JOIN teacher_classes tc ON c.class_id = tc.class_id
                 WHERE c.class_id = $1 AND (c.teacher_id = $2 OR tc.teacher_id = $2)`,
                [material.rows[0].class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ материалыг устгах эрхгүй' });
            }
        }

        await pool.query('DELETE FROM materials WHERE material_id = $1', [id]);

        // Optional: Delete physical file if exists
        // if (material.rows[0].content_url.startsWith('uploads/')) { fs.unlink... }

        res.json({ message: 'Материал устгагдлаа' });
    } catch (error) {
        console.error('Delete material error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
