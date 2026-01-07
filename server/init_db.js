const pool = require('./db');
const fs = require('fs');
const path = require('path');

const runInit = async () => {
    try {
        console.log('Reading database.sql...');
        const sql = fs.readFileSync(path.join(__dirname, 'database.sql')).toString();

        console.log('Executing SQL commands...');
        await pool.query(sql);

        console.log('Database initialized successfully with dummy data!');
        process.exit(0);
    } catch (err) {
        console.error('Error initializing database:', err.message);
        process.exit(1);
    }
};

runInit();
