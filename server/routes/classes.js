const express = require('express');
const pool = require('../db');
const { authMiddleware, requireRole } = require('../middleware/auth');
const router = express.Router();

// Get all classes
router.get('/', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT c.*, u.full_name as teacher_name 
      FROM classes c 
      LEFT JOIN users u ON c.teacher_id = u.user_id 
      ORDER BY c.created_at DESC
    `);
        res.json(result.rows);
    } catch (error) {
        console.error('Get classes error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get classes for a teacher (Homeroom + Subject Classes)
router.get('/teacher/:teacherId', authMiddleware, async (req, res) => {
    try {
        const { teacherId } = req.params;
        // Use a set to avoid duplicates if teacher is both homeroom and subject teacher
        const result = await pool.query(`
            SELECT DISTINCT c.*, u.full_name as teacher_name
            FROM classes c
            LEFT JOIN users u ON c.teacher_id = u.user_id
            LEFT JOIN teacher_classes tc ON c.class_id = tc.class_id
            WHERE c.teacher_id = $1 OR tc.teacher_id = $1
            ORDER BY c.created_at DESC
        `, [teacherId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Get teacher classes error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get single class with details
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const classResult = await pool.query(`
      SELECT c.*, u.full_name as teacher_name 
      FROM classes c 
      LEFT JOIN users u ON c.teacher_id = u.user_id 
      WHERE c.class_id = $1
    `, [id]);

        if (classResult.rows.length === 0) {
            return res.status(404).json({ error: 'Анги олдсонгүй' });
        }

        // Get materials for this class
        const materials = await pool.query(
            'SELECT * FROM materials WHERE class_id = $1 ORDER BY created_at DESC',
            [id]
        );

        // Get assignments for this class
        const assignments = await pool.query(
            'SELECT * FROM assignments WHERE class_id = $1 ORDER BY due_date ASC',
            [id]
        );

        res.json({
            ...classResult.rows[0],
            materials: materials.rows,
            assignments: assignments.rows
        });
    } catch (error) {
        console.error('Get class error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Create class (Admin only)
router.post('/', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { class_name, profession, grade, teacher_id } = req.body;

        const insertRes = await pool.query(
            'INSERT INTO classes (class_name, profession, grade, teacher_id) VALUES ($1, $2, $3, $4)',
            [class_name, profession, grade, teacher_id]
        );
        const classRes = await pool.query('SELECT * FROM classes WHERE class_id = $1', [insertRes.lastID]);
        const result = { rows: [classRes.rows[0]] };

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Create class error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Update class (Admin only)
router.put('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { class_name, profession, grade, teacher_id } = req.body;

        const updateRes = await pool.query(
            'UPDATE classes SET class_name = $1, profession = $2, grade = $3, teacher_id = $4 WHERE class_id = $5',
            [class_name, profession, grade, teacher_id, id]
        );

        if (updateRes.rowCount === 0) {
            return res.status(404).json({ error: 'Анги олдсонгүй' });
        }

        const classRes = await pool.query('SELECT * FROM classes WHERE class_id = $1', [id]);
        const result = { rows: [classRes.rows[0]] };

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Анги олдсонгүй' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Update class error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Delete class (Admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), async (req, res) => {
    try {
        const { id } = req.params;

        // Delete related data first
        await pool.query('DELETE FROM submissions WHERE assignment_id IN (SELECT assignment_id FROM assignments WHERE class_id = $1)', [id]);
        await pool.query('DELETE FROM assignments WHERE class_id = $1', [id]);
        await pool.query('DELETE FROM materials WHERE class_id = $1', [id]);

        const check = await pool.query('SELECT * FROM classes WHERE class_id = $1', [id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ error: 'Анги олдсонгүй' });
        }
        await pool.query('DELETE FROM classes WHERE class_id = $1', [id]);
        const result = { rowCount: 1, rows: [check.rows[0]] };

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Анги олдсонгүй' });
        }

        res.json({ message: 'Анги устгагдлаа' });
    } catch (error) {
        console.error('Delete class error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

module.exports = router;
