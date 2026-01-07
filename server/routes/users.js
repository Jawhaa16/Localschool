const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const router = express.Router();

// Get all users (Admin only)
router.get('/', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT u.user_id, u.full_name, u.email, u.role, u.class_id, u.subject, c.class_name, u.created_at FROM users u LEFT JOIN classes c ON u.class_id = c.class_id ORDER BY u.created_at DESC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get users by role
router.get('/role/:role', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { role } = req.params;
        const result = await pool.query(
            'SELECT u.user_id, u.full_name, u.email, u.role, u.class_id, u.subject, c.class_name, u.created_at FROM users u LEFT JOIN classes c ON u.class_id = c.class_id WHERE u.role = $1 ORDER BY u.created_at DESC',
            [role]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get users by role error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get students for current teacher
router.get('/teacher-students', authMiddleware, requireRole('teacher'), async (req, res) => {
    try {
        const teacherId = req.user.user_id; // from auth middleware
        const result = await pool.query(
            `SELECT u.user_id, u.full_name, u.email, u.role, u.class_id, c.class_name, u.created_at 
             FROM users u 
             JOIN classes c ON u.class_id = c.class_id 
             WHERE u.role = 'student' 
             AND (
                c.teacher_id = $1 
                OR EXISTS (
                    SELECT 1 FROM teacher_classes tc 
                    WHERE tc.class_id = c.class_id AND tc.teacher_id = $1
                )
             )
             ORDER BY u.created_at DESC`,
            [teacherId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get teacher students error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get students by class ID (Teacher/Admin)
router.get('/class/:classId', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { classId } = req.params;
        const result = await pool.query(
            'SELECT u.user_id, u.full_name, u.email FROM users u WHERE u.class_id = $1 AND u.role = \'student\' ORDER BY u.full_name',
            [classId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get class students error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Create user (Admin only)
router.post('/', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { full_name, email, password, role, class_id, subject } = req.body;

        // Check if exists
        const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: 'Энэ имэйл аль хэдийн бүртгэгдсэн' });
        }

        // Password validation
        if (password.length < 8) {
            return res.status(400).json({ error: 'Нууц үг дор хаяж 8 оронтой байх ёстой' });
        }
        if (!/[A-Z]/.test(password)) {
            return res.status(400).json({ error: 'Нууц үг дор хаяж нэг том үсэг агуулсан байх ёстой' });
        }
        if (!/\d/.test(password)) {
            return res.status(400).json({ error: 'Нууц үг дор хаяж нэг тоо агуулсан байх ёстой' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const insertRes = await pool.query(
            'INSERT INTO users (full_name, email, password, role, class_id, subject) VALUES ($1, $2, $3, $4, $5, $6)',
            [full_name, email, hashedPassword, role, class_id || null, subject || null]
        );

        const userRes = await pool.query('SELECT u.user_id, u.full_name, u.email, u.role, u.class_id, u.subject, c.class_name FROM users u LEFT JOIN classes c ON u.class_id = c.class_id WHERE u.user_id = $1', [insertRes.lastID]);
        const result = { rows: [userRes.rows[0]] };

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Update user (Admin only)
router.put('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { full_name, email, role, password, class_id, subject } = req.body;

        let query, params;

        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            query = 'UPDATE users SET full_name = $1, email = $2, role = $3, password = $4, class_id = $5, subject = $6 WHERE user_id = $7';
            params = [full_name, email, role, hashedPassword, class_id || null, subject || null, id];
        } else {
            query = 'UPDATE users SET full_name = $1, email = $2, role = $3, class_id = $4, subject = $5 WHERE user_id = $6';
            params = [full_name, email, role, class_id || null, subject || null, id];
        }

        const updateRes = await pool.query(query, params);
        if (updateRes.rowCount === 0) {
            return res.status(404).json({ error: 'Хэрэглэгч олдсонгүй' });
        }

        const userRes = await pool.query('SELECT u.user_id, u.full_name, u.email, u.role, u.class_id, u.subject, c.class_name FROM users u LEFT JOIN classes c ON u.class_id = c.class_id WHERE u.user_id = $1', [id]);
        const result = { rows: [userRes.rows[0]] };

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Хэрэглэгч олдсонгүй' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get assigned classes for teacher (Admin only)
router.get('/:id/classes', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT class_id FROM teacher_classes WHERE teacher_id = $1', [id]);
        res.json(result.rows.map(r => r.class_id));
    } catch (error) {
        console.error('Get assigned classes error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Assign classes to teacher (Admin only)
router.post('/:id/classes', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { class_ids } = req.body; // Array of numbers

        // Delete old assignments
        await pool.query('DELETE FROM teacher_classes WHERE teacher_id = $1', [id]);

        // Insert new ones
        if (class_ids && class_ids.length > 0) {
            for (const classId of class_ids) {
                await pool.query(
                    'INSERT INTO teacher_classes (teacher_id, class_id) VALUES ($1, $2)',
                    [id, classId]
                );
            }
        }

        res.json({ message: 'Ангиуд хуваарилагдлаа' });
    } catch (error) {
        console.error('Assign classes error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Delete user (Admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const check = await pool.query('SELECT * FROM users WHERE user_id = $1', [id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ error: 'Хэрэглэгч олдсонгүй' });
        }
        const result = await pool.query('DELETE FROM users WHERE user_id = $1', [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Хэрэглэгч олдсонгүй' });
        }

        res.json({ message: 'Хэрэглэгч устгагдлаа' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
