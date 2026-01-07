const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get assignments for a class
router.get('/class/:classId', authMiddleware, async (req, res) => {
    try {
        const { classId } = req.params;
        const result = await pool.query(
            'SELECT * FROM assignments WHERE class_id = $1 ORDER BY due_date ASC',
            [classId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get assignments error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get single assignment with submissions (for teachers)
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const assignment = await pool.query('SELECT * FROM assignments WHERE assignment_id = $1', [id]);

        if (assignment.rows.length === 0) {
            return res.status(404).json({ error: 'Даалгавар олдсонгүй' });
        }

        const assignmentData = assignment.rows[0];

        // If teacher or admin, include all submissions
        if (req.user.role === 'teacher' || req.user.role === 'admin') {
            const submissions = await pool.query(`
        SELECT s.*, u.full_name as student_name 
        FROM submissions s 
        JOIN users u ON s.student_id = u.user_id 
        WHERE s.assignment_id = $1 
        ORDER BY s.submitted_at DESC
      `, [id]);
            assignmentData.submissions = submissions.rows;
        }
        // If student, only include their own submission
        else if (req.user.role === 'student') {
            const submission = await pool.query(
                'SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2',
                [id, req.user.user_id]
            );
            assignmentData.mySubmission = submission.rows[0] || null;
        }

        res.json(assignmentData);
    } catch (error) {
        console.error('Get assignment error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Create assignment (Teacher only - for their own class)
router.post('/', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { class_id, title, description, due_date } = req.body;

        // If teacher, verify they own this class
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                'SELECT * FROM classes WHERE class_id = $1 AND teacher_id = $2',
                [class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ ангид даалгавар үүсгэх эрхгүй' });
            }
        }

        const insertRes = await pool.query(
            'INSERT INTO assignments (class_id, title, description, due_date) VALUES ($1, $2, $3, $4)',
            [class_id, title, description, due_date]
        );
        const assignRes = await pool.query('SELECT * FROM assignments WHERE assignment_id = $1', [insertRes.lastID]);
        const result = { rows: [assignRes.rows[0]] };

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Create assignment error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Update assignment
router.put('/:id', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, due_date } = req.body;

        const assignment = await pool.query('SELECT * FROM assignments WHERE assignment_id = $1', [id]);
        if (assignment.rows.length === 0) {
            return res.status(404).json({ error: 'Даалгавар олдсонгүй' });
        }

        // If teacher, verify they own this class
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                'SELECT * FROM classes WHERE class_id = $1 AND teacher_id = $2',
                [assignment.rows[0].class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ даалгаврыг засах эрхгүй' });
            }
        }

        await pool.query(
            'UPDATE assignments SET title = $1, description = $2, due_date = $3 WHERE assignment_id = $4',
            [title, description, due_date, id]
        );
        const assignRes = await pool.query('SELECT * FROM assignments WHERE assignment_id = $1', [id]);
        const result = { rows: [assignRes.rows[0]] };

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Update assignment error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Delete assignment
router.delete('/:id', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { id } = req.params;

        const assignment = await pool.query('SELECT * FROM assignments WHERE assignment_id = $1', [id]);
        if (assignment.rows.length === 0) {
            return res.status(404).json({ error: 'Даалгавар олдсонгүй' });
        }

        // If teacher, verify they own this class
        if (req.user.role === 'teacher') {
            const classCheck = await pool.query(
                'SELECT * FROM classes WHERE class_id = $1 AND teacher_id = $2',
                [assignment.rows[0].class_id, req.user.user_id]
            );
            if (classCheck.rows.length === 0) {
                return res.status(403).json({ error: 'Та энэ даалгаврыг устгах эрхгүй' });
            }
        }

        // Delete submissions first
        await pool.query('DELETE FROM submissions WHERE assignment_id = $1', [id]);
        await pool.query('DELETE FROM assignments WHERE assignment_id = $1', [id]);

        res.json({ message: 'Даалгавар устгагдлаа' });
    } catch (error) {
        console.error('Delete assignment error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
