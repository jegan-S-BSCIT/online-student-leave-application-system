# MySQL Setup Guide

## Application Converted to MySQL

This application has been successfully converted from MongoDB to MySQL.

## Prerequisites

1. **Install MySQL Server**
   - Download from: https://dev.mysql.com/downloads/mysql/
   - Or install via package manager:
     - Windows: Download MySQL Installer
     - Mac: `brew install mysql`
     - Linux: `sudo apt-get install mysql-server`

2. **Start MySQL Service**
   - Windows: MySQL service should start automatically
   - Mac: `brew services start mysql`
   - Linux: `sudo systemctl start mysql`

## Setup Steps

### 1. Configure Database Connection

Create a `.env` file in the project root (optional):

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=student_leave_system
JWT_SECRET=your-secret-key-here
PORT=5000
```

### 2. Initialize Database

Run the database initialization script:

```bash
npm run init-db
```

This will:
- Create the `student_leave_system` database
- Create `users` and `leaves` tables
- Create a default admin user

### 3. Start the Server

```bash
npm start
```

The server will run on http://localhost:5000

## Default Credentials

**Admin Login:**
- Email: `admin@student.edu`
- Password: `admin123`

**Important:** Change the admin password after first login!

## Database Schema

### Users Table
- id (VARCHAR 36, PRIMARY KEY)
- studentId (VARCHAR 50, UNIQUE)
- name (VARCHAR 255)
- email (VARCHAR 255, UNIQUE)
- password (VARCHAR 255, hashed)
- role (ENUM: student, faculty, admin)
- department (VARCHAR 100)
- semester (INT)
- phone (VARCHAR 20)
- parentPhone (VARCHAR 20)
- address (TEXT)
- isActive (BOOLEAN)
- createdAt, updatedAt (TIMESTAMP)

### Leaves Table
- id (VARCHAR 36, PRIMARY KEY)
- studentId (VARCHAR 36, FOREIGN KEY)
- studentName, studentEmail (VARCHAR 255)
- department (VARCHAR 100)
- semester (INT)
- leaveType (ENUM: sick, personal, emergency, other)
- startDate, endDate (DATE)
- reason (TEXT)
- document (VARCHAR 500)
- status (ENUM: pending, approved, rejected)
- facultyId (VARCHAR 36)
- facultyName (VARCHAR 255)
- facultyRemarks, adminRemarks (TEXT)
- facultyActionDate (TIMESTAMP)
- submittedAt, updatedAt (TIMESTAMP)

## Migration from MongoDB

The application has been migrated from MongoDB to MySQL with the following changes:

1. **Database Connection**: Using `mysql2/promise` instead of Mongoose
2. **Models**: Converted to class-based models with static methods
3. **Queries**: Replaced Mongoose queries with SQL queries
4. **Schema**: Moved from MongoDB collections to MySQL tables

## Troubleshooting

### MySQL Connection Failed

1. **Check if MySQL is running:**
   ```bash
   # Windows
   net start MySQL80
   
   # Mac
   brew services list
   
   # Linux
   sudo systemctl status mysql
   ```

2. **Verify credentials:**
   - Make sure your MySQL username and password in `.env` are correct
   - Default is usually `root` with empty password for local development

3. **Check port:**
   - MySQL default port is 3306
   - Make sure it's not blocked by firewall

### Database Access Denied

```bash
mysql -u root -p
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'your_password';
FLUSH PRIVILEGES;
```

## API Endpoints

All endpoints remain the same as before:

- **Auth**: `/api/auth/*`
- **Student**: `/api/student/*`
- **Faculty**: `/api/faculty/*`
- **Admin**: `/api/admin/*`

## Note About Route Updates

Some routes may still need updates for complex Mongoose features like:
- Population (joins)
- Complex aggregations
- Virtual fields

These will be updated as needed. Basic CRUD operations are fully functional.
