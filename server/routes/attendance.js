const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get attendance for a class on a date
router.get('/:classId/:date', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { classId, date } = req.params;
        const result = await pool.query(
            'SELECT * FROM attendance WHERE class_id = $1 AND date = $2',
            [classId, date]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Get attendance error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Bulk upsert attendance
router.post('/', authMiddleware, requireRole('admin', 'teacher'), async (req, res) => {
    try {
        const { class_id, date, records } = req.body; // records: [{student_id, status}, ...]

        for (const record of records) {
            const existing = await pool.query(
                'SELECT * FROM attendance WHERE class_id = $1 AND student_id = $2 AND date = $3',
                [class_id, record.student_id, date]
            );

            if (existing.rows.length > 0) {
                await pool.query(
                    'UPDATE attendance SET status = $1, recorded_by = $2 WHERE id = $3',
                    [record.status, req.user.user_id, existing.rows[0].id]
                );
            } else {
                await pool.query(
                    'INSERT INTO attendance (class_id, student_id, date, status, recorded_by) VALUES ($1, $2, $3, $4, $5)',
                    [class_id, record.student_id, date, record.status, req.user.user_id]
                );
            }
        }
        res.json({ message: 'Ирц бүртгэгдлээ' });
    } catch (error) {
        console.error('Save attendance error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
