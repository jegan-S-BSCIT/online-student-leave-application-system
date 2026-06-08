-- Create Database
CREATE DATABASE IF NOT EXISTS student_leave_system;
USE student_leave_system;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    studentId VARCHAR(50) UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'faculty', 'admin') NOT NULL DEFAULT 'student',
    department VARCHAR(100),
    semester INT,
    phone VARCHAR(20),
    parentPhone VARCHAR(20),
    address TEXT,
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_studentId (studentId),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Leaves Table
CREATE TABLE IF NOT EXISTS leaves (
    id VARCHAR(36) PRIMARY KEY,
    studentId VARCHAR(36) NOT NULL,
    studentName VARCHAR(255),
    studentEmail VARCHAR(255),
    department VARCHAR(100),
    semester INT,
    leaveType ENUM('sick', 'personal', 'emergency', 'other') NOT NULL,
    startDate DATE NOT NULL,
    endDate DATE NOT NULL,
    reason TEXT NOT NULL,
    document VARCHAR(500),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    facultyId VARCHAR(36),
    facultyName VARCHAR(255),
    facultyRemarks TEXT,
    facultyActionDate TIMESTAMP NULL,
    adminRemarks TEXT,
    submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (facultyId) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_studentId (studentId),
    INDEX idx_status (status),
    INDEX idx_facultyId (facultyId),
    INDEX idx_dates (startDate, endDate)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default admin user (password: admin123)
INSERT INTO users (id, name, email, password, role, isActive)
VALUES (
    UUID(),
    'System Admin',
    'admin@student.edu',
    '$2a$10$6FvM7W5xN5Z7X5Z5Z5Z5ZeO5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z',
    'admin',
    true
) ON DUPLICATE KEY UPDATE id=id;
