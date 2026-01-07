const bcrypt = require('bcryptjs');
const { getDB } = require('./db');
const db = getDB();

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function setupDatabase() {
  try {
    console.log('🔧 Setting up SQLite database...');

    // Enable foreign keys
    await run('PRAGMA foreign_keys = ON');

    // Create Tables
    // 1. Users
    await run(`
      CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER,
        subject TEXT,
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT CHECK(role IN ('admin', 'teacher', 'student')) NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Classes
    await run(`
      CREATE TABLE IF NOT EXISTS classes (
        class_id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_name TEXT NOT NULL,
        profession TEXT,
        grade INTEGER,
        teacher_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacher_id) REFERENCES users(user_id) ON DELETE SET NULL
      )
    `);

    // 3. Teacher Classes (Association table for Subject Teachers)
    await run(`
      CREATE TABLE IF NOT EXISTS teacher_classes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        teacher_id INTEGER NOT NULL,
        class_id INTEGER NOT NULL,
        FOREIGN KEY (teacher_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE,
        UNIQUE(teacher_id, class_id)
      )
    `);

    // 3. Materials
    await run(`
      CREATE TABLE IF NOT EXISTS materials (
        material_id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER,
        title TEXT NOT NULL,
        content_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE
      )
    `);

    // 4. Assignments
    await run(`
      CREATE TABLE IF NOT EXISTS assignments (
        assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        due_date DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE
      )
    `);

    // 5. Submissions
    await run(`
      CREATE TABLE IF NOT EXISTS submissions (
        submission_id INTEGER PRIMARY KEY AUTOINCREMENT,
        assignment_id INTEGER NOT NULL,
        student_id INTEGER NOT NULL,
        content TEXT,
        file_url TEXT,
        grade INTEGER,
        submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (assignment_id) REFERENCES assignments(assignment_id) ON DELETE CASCADE,
        FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE
      )
    `);

    // 6. Announcements
    await run(`
      CREATE TABLE IF NOT EXISTS announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
      )
    `);

    // 7. Attendance
    await run(`
      CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        class_id INTEGER NOT NULL,
        student_id INTEGER NOT NULL,
        date DATE NOT NULL,
        status TEXT NOT NULL, -- 'present', 'absent', 'late', 'excused'
        recorded_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (class_id) REFERENCES classes(class_id) ON DELETE CASCADE,
        FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (recorded_by) REFERENCES users(user_id) ON DELETE SET NULL,
        UNIQUE(class_id, student_id, date)
      )
    `);

    console.log('✅ Tables created.');

    // Check if admin exists to avoid dry run duplicates
    const checkAdmin = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM users WHERE email = 'jawhacntwt@gmail.com'", (err, row) => {
        if (err) reject(err); else resolve(row);
      });
    });

    if (!checkAdmin) {
      console.log('Creating admin user...');
      const adminPass = await bcrypt.hash('Jawha0716.', 10);

      try {
        await run(`
          INSERT INTO users (full_name, email, password, role) VALUES 
          (?, ?, ?, 'admin')
        `, [
          'Админ', 'jawhacntwt@gmail.com', adminPass
        ]);

        console.log('✅ Admin user created.');
      } catch (err) {
        console.error('Error inserting data:', err);
      }
    } else {
      console.log('ℹ️ Admin user already exists.');
    }

    console.log('✅ SQLite database setup complete!');
    console.log('');
    console.log('📋 Admin account:');
    console.log('   Email:    jawhacntwt@gmail.com');
    // Not showing password in log for security, although it's local
    console.log('   Password: (As set by user)');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

setupDatabase();
