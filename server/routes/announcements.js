const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get all announcements
router.get('/', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query('SELECT a.*, u.full_name as author FROM announcements a LEFT JOIN users u ON a.created_by = u.user_id ORDER BY a.created_at DESC');
        res.json(result.rows);
    } catch (error) {
        console.error('Get announcements error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Create (Admin only)
router.post('/', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { title, content } = req.body;
        await pool.query('INSERT INTO announcements (title, content, created_by) VALUES ($1, $2, $3)',
            [title, content, req.user.user_id]);
        res.status(201).json({ message: 'Зарлал нэмэгдлээ' });
    } catch (error) {
        console.error('Create announcement error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Delete (Admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        await pool.query('DELETE FROM announcements WHERE id = $1', [req.params.id]);
        res.json({ message: 'Зарлал устгагдлаа' });
    } catch (error) {
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
