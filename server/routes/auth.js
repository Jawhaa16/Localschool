const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const router = express.Router();

// Register
router.post('/register', async (req, res) => {
    try {
        const { full_name, email, password, role } = req.body;

        // Check if user exists
        const existingUser = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(400).json({ error: 'Энэ имэйл аль хэдийн бүртгэгдсэн байна' });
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

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert user
        // SQLite doesn't support RETURNING in older versions or standard driver usage easily
        const insertRes = await pool.query(
            'INSERT INTO users (full_name, email, password, role) VALUES ($1, $2, $3, $4)',
            [full_name, email, hashedPassword, role || 'student']
        );

        const userId = insertRes.lastID;
        const userRes = await pool.query('SELECT user_id, full_name, email, role FROM users WHERE user_id = $1', [userId]);
        const user = userRes.rows[0];

        // Generate token
        const token = jwt.sign(
            { user_id: user.user_id, email: user.email, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
        );

        res.status(201).json({ user, token });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Имэйл эсвэл нууц үг буруу байна' });
        }

        const user = result.rows[0];

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Имэйл эсвэл нууц үг буруу байна' });
        }

        // Generate token
        const token = jwt.sign(
            { user_id: user.user_id, email: user.email, role: user.role, full_name: user.full_name },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
        );

        res.json({
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            },
            token
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Серверийн алдаа' });
    }
});

// Get current user
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ error: 'Токен байхгүй' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

        const result = await pool.query(
            'SELECT user_id, full_name, email, role FROM users WHERE user_id = $1',
            [decoded.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Хэрэглэгч олдсонгүй' });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Get me error:', error);
        res.status(401).json({ error: 'Токен буруу' });
    }
});

module.exports = router;
