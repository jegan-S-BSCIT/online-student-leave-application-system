const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db;

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

const connectDB = async () => {
  try {
    const SQL = await initSqlJs();
    
    // Load existing database or create new one
    if (fs.existsSync(DB_PATH)) {
      const buffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(buffer);
      console.log('✅ SQLite Database Loaded Successfully');
    } else {
      db = new SQL.Database();
      console.log('✅ SQLite Database Created Successfully');
      
      // Initialize database schema
      await initializeSchema();
    }
  } catch (error) {
    console.error('❌ Database Connection Failed:', error.message);
    console.log('⚠️  Server will continue running without database connection');
  }
};

const initializeSchema = async () => {
  try {
    // Create users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        studentId TEXT UNIQUE,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        department TEXT,
        semester INTEGER,
        phone TEXT,
        parentPhone TEXT,
        address TEXT,
        isActive INTEGER DEFAULT 1,
        createdAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now'))
      )
    `);

    // Create leaves table
    db.run(`
      CREATE TABLE IF NOT EXISTS leaves (
        id TEXT PRIMARY KEY,
        studentId TEXT NOT NULL,
        studentName TEXT,
        studentEmail TEXT,
        department TEXT,
        semester INTEGER,
        leaveType TEXT NOT NULL,
        startDate TEXT NOT NULL,
        endDate TEXT NOT NULL,
        reason TEXT NOT NULL,
        document TEXT,
        status TEXT DEFAULT 'pending',
        facultyId TEXT,
        facultyName TEXT,
        facultyRemarks TEXT,
        facultyActionDate TEXT,
        adminRemarks TEXT,
        submittedAt TEXT DEFAULT (datetime('now')),
        updatedAt TEXT DEFAULT (datetime('now'))
      )
    `);

    // Create notifications table
    db.run(`
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        recipientId TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT DEFAULT 'info',
        leaveId TEXT,
        isRead INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (recipientId) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create default admin user
    const bcrypt = require('bcryptjs');
    const { v4: uuidv4 } = require('uuid');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    db.run(`
      INSERT OR IGNORE INTO users (id, name, email, password, role, isActive)
      VALUES (?, 'System Admin', 'admin@student.edu', ?, 'admin', 1)
    `, [uuidv4(), hashedPassword]);

    saveDatabase();
    console.log('✅ Database schema initialized');
    console.log('   Default Admin: admin@student.edu / admin123');
  } catch (error) {
    console.error('Schema initialization error:', error);
  }
};

const getDB = () => db;

const saveDatabase = () => {
  if (db) {
    const data = db.export();
    fs.writeFileSync(DB_PATH, data);
  }
};

// Save database periodically and on exit
setInterval(saveDatabase, 5000); // Save every 5 seconds

process.on('exit', saveDatabase);
process.on('SIGINT', () => {
  saveDatabase();
  process.exit();
});

module.exports = { connectDB, getDB, saveDatabase };
