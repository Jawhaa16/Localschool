const jwt = require('jsonwebtoken');
require('dotenv').config();

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Токен байхгүй байна' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ error: 'Токен буруу байна' });
    }
};

// Role checking middleware
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Нэвтрээгүй байна' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Эрх хүрэлцэхгүй байна' });
        }
        next();
    };
};

module.exports = { authMiddleware, requireRole };
