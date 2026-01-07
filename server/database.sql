-- Та эхлээд 'localschool_db' нэртэй database-ээ үүсгэсэн байх ёстой.

-- Drop tables if exist
DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS users;

-- 1. Users table
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('admin', 'teacher', 'student')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Classes table
CREATE TABLE classes (
    class_id SERIAL PRIMARY KEY,
    class_name VARCHAR(50) NOT NULL,
    teacher_id INTEGER REFERENCES users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Course Materials
CREATE TABLE materials (
    material_id SERIAL PRIMARY KEY,
    class_id INTEGER REFERENCES classes(class_id),
    title VARCHAR(255) NOT NULL,
    content_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Assignments
CREATE TABLE assignments (
    assignment_id SERIAL PRIMARY KEY,
    class_id INTEGER REFERENCES classes(class_id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Submissions
CREATE TABLE submissions (
    submission_id SERIAL PRIMARY KEY,
    assignment_id INTEGER REFERENCES assignments(assignment_id),
    student_id INTEGER REFERENCES users(user_id),
    content_url TEXT,
    grade VARCHAR(10),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DUMMY DATA Оруулах
INSERT INTO users (full_name, email, password, role) VALUES 
('Admin Batchuluun', 'admin@example.com', 'admin123', 'admin'),
('Teacher Erdenetuguldur', 'teacher@example.com', 'teacher123', 'teacher'),
('Student Temuulen', 'student@example.com', 'student123', 'student');

INSERT INTO classes (class_name, teacher_id) VALUES 
('Mathematics 101', 2),
('Physics Intro', 2);

INSERT INTO materials (class_id, title, content_url) VALUES 
(1, 'Algebra Basics', 'https://example.com/algebra.pdf');
