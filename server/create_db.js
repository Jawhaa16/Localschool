const { Client } = require('pg');
require('dotenv').config();

async function createDatabase() {
    const client = new Client({
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        database: 'postgres', // Connect to default database first
    });

    try {
        await client.connect();
        console.log('✅ Connected to postgres database successfully!');

        // Check if database exists
        const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = '${process.env.DB_NAME}'`);

        if (res.rows.length === 0) {
            console.log(`Creating database ${process.env.DB_NAME}...`);
            await client.query(`CREATE DATABASE "${process.env.DB_NAME}"`);
            console.log('✅ Database created successfully!');
        } else {
            console.log(`ℹ️ Database ${process.env.DB_NAME} already exists.`);
        }

        await client.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.code === '28P01') {
            console.error('🔒 Authentication failed! Please check your password in .env file.');
        }
        process.exit(1);
    }
}

createDatabase();
