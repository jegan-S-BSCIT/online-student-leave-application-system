# 📚 AUTHENTICATION IMPLEMENTATION GUIDE
## Online Student Leave Application System

**Version**: 1.0.0  
**Date**: February 5, 2026  
**Status**: ✅ COMPLETE  

---

## TABLE OF CONTENTS

1. [Architecture Overview](#architecture-overview)
2. [File Structure](#file-structure)
3. [How Each Component Works](#how-each-component-works)
4. [API Endpoints Reference](#api-endpoints-reference)
5. [Frontend Integration](#frontend-integration)
6. [Backend Implementation](#backend-implementation)
7. [Database Schema](#database-schema)
8. [Security Features](#security-features)
9. [Testing Guide](#testing-guide)
10. [Troubleshooting](#troubleshooting)

---

## ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────┐
│                     USER BROWSER                             │
├─────────────────────────────────────────────────────────────┤
│  login.html ──────────→ /api/auth/login  ←────── server.js  │
│  register.html ─────→ /api/auth/register ←────── routes/    │
│  dashboard.html ───→ /api/[resource] ←──────── auth.js      │
└─────────────────────────────────────────────────────────────┘
         │
         │ JavaScript
         ├── js/login.js
         ├── js/register.js
         ├── js/auth-utils.js (TOKEN MANAGEMENT)
         ├── js/socket-client.js
         └── js/student-dashboard.js
         │
         │ localStorage
         ├── token: "eyJhbGciOiJIUzI1NiIs..."
         └── user: { id, name, role, email, ... }

┌─────────────────────────────────────────────────────────────┐
│                   BACKEND (Node.js)                          │
├─────────────────────────────────────────────────────────────┤
│  server.js ─→ Express Server (port 5000)                     │
│       ↓                                                       │
│  middleware/auth.js ─→ verifyToken, authorize              │
│       ↓                                                       │
│  routes/auth.js ─→ /register, /login, /validate            │
│       ↓                                                       │
│  models/User.js ─→ Database operations                      │
│       ↓                                                       │
│  config/database.js ─→ SQLite (users table)                 │
└─────────────────────────────────────────────────────────────┘

FLOW DIAGRAM:

1. USER REGISTERS
   ┌──────────────────┐
   │  register.html   │
   │  Fill form       │
   └────────┬─────────┘
            ↓
   ┌──────────────────┐
   │  register.js     │
   │  Validate inputs │
   └────────┬─────────┘
            ↓
   ┌──────────────────────────────────┐
   │  fetchAPI('/auth/register')      │
   │  POST to backend                 │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  routes/auth.js → /register      │
   │  - Validate request              │
   │  - Check duplicate email         │
   │  - Hash password with bcryptjs   │
   │  - Save to database              │
   │  - Generate JWT token            │
   │  - Return token + user           │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  register.js receives response   │
   │  - auth.setToken(token)          │
   │  - auth.setUser(user)            │
   │  - Redirect to dashboard         │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────┐
   │ student-         │
   │ dashboard.html   │
   │ (LOGGED IN)      │
   └──────────────────┘

2. USER LOGS IN
   ┌──────────────────┐
   │  login.html      │
   │  Fill form       │
   └────────┬─────────┘
            ↓
   ┌──────────────────┐
   │  login.js        │
   │  Validate inputs │
   └────────┬─────────┘
            ↓
   ┌──────────────────────────────────┐
   │  fetchAPI('/auth/login')         │
   │  POST email + password           │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  routes/auth.js → /login         │
   │  - Find user by email            │
   │  - Verify password (bcryptjs)    │
   │  - Check account active          │
   │  - Generate JWT token            │
   │  - Return token + user           │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  login.js receives token         │
   │  - auth.setToken(token)          │
   │  - auth.setUser(user)            │
   │  - Redirect to dashboard         │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────┐
   │ appropriate      │
   │ dashboard        │
   │ (LOGGED IN)      │
   └──────────────────┘

3. USER MAKES API REQUEST
   ┌──────────────────────────────────┐
   │  student-dashboard.js            │
   │  fetch('/api/student/leaves')    │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  fetchAPI() adds token to        │
   │  Authorization: Bearer <token>   │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  middleware/auth.js              │
   │  verifyToken middleware:         │
   │  - Extract token from header     │
   │  - Verify JWT signature          │
   │  - Extract userId and role       │
   │  - Attach to req.userId          │
   │  - Call next()                   │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  routes/student.js               │
   │  GET /student/leaves             │
   │  - Query database                │
   │  - Return user's leaves only     │
   └────────┬──────────────────────────┘
            ↓
   ┌──────────────────────────────────┐
   │  student-dashboard.js receives   │
   │  data and displays leaves        │
   └──────────────────────────────────┘

4. SESSION VALIDATION (PREVENT REDIRECT LOOPS)
   ┌──────────────────┐
   │  User clicks     │
   │  login.html      │
   └────────┬─────────┘
            ↓
   ┌────────────────────────────────────────┐
   │  login.js DOMContentLoaded:            │
   │  if (auth.isAuthenticated())           │
   │    const isValid =                     │
   │      await auth.validateSession()      │
   │    if (isValid) redirect to dashboard  │
   │  else show login form                  │
   └────────┬─────────────────────────────┘
            ↓
   ┌────────────────────────────────────────┐
   │  auth.validateSession():               │
   │  POST /api/auth/validate with token    │
   │  GET user from database                │
   │  Verify user is active                 │
   │  Return success/failure                │
   └────────┬─────────────────────────────┘
            ↓
   ┌────────────────────────────────────────┐
   │  If valid: Redirect to dashboard       │
   │  If invalid: Show login form           │
   │                                        │
   │  ✅ NO REDIRECT LOOP!                 │
   └────────────────────────────────────────┘
```

---

## FILE STRUCTURE

```
project-root/
│
├── js/
│   ├── auth-utils.js          ← Central auth management
│   │   ├── getToken()
│   │   ├── setToken()
│   │   ├── getUser()
│   │   ├── setUser()
│   │   ├── logout()
│   │   ├── isAuthenticated()
│   │   ├── validateSession()
│   │   ├── redirectToDashboard()
│   │   ├── fetchAPI()
│   │   ├── showToast()
│   │   ├── showLoading()
│   │   └── hideLoading()
│   │
│   ├── login.js               ← Login form handling
│   │   └── Form submission logic
│   │
│   ├── register.js            ← Registration form handling
│   │   ├── Role-based field visibility
│   │   └── Form submission logic
│   │
│   └── socket-client.js       ← Real-time events
│
├── login.html                 ← Login page UI
│
├── register.html              ← Registration page UI
│
├── student-dashboard.html     ← Protected dashboard
│
├── routes/
│   ├── auth.js                ← Authentication endpoints
│   │   ├── POST /register
│   │   ├── POST /login
│   │   └── POST /validate
│   │
│   ├── student.js             ← Student endpoints (protected)
│   ├── faculty.js             ← Faculty endpoints (protected)
│   └── admin.js               ← Admin endpoints (protected)
│
├── middleware/
│   └── auth.js                ← Token verification & auth middleware
│       ├── verifyToken
│       ├── authorize
│       └── generateToken
│
├── models/
│   ├── User.js                ← User database model
│   │   ├── create()
│   │   ├── findByEmail()
│   │   ├── findById()
│   │   ├── comparePassword()
│   │   └── update()
│   │
│   └── Leave.js
│
├── config/
│   └── database.js            ← SQLite setup
│       ├── Database initialization
│       ├── Table creation
│       └── saveDatabase()
│
└── server.js                  ← Main Express server
    └── Express app setup
```

---

## HOW EACH COMPONENT WORKS

### 1. auth-utils.js (Token Management Hub)

**Purpose**: Central point for all authentication operations

**Key Functions**:

```javascript
// Get JWT token from browser storage
auth.getToken()
// Returns: "eyJhbGciOiJIUzI1NiIs..." or null

// Store JWT token in browser storage
auth.setToken(token)
// Stores for later use in API calls

// Get user object from browser storage
auth.getUser()
// Returns: { id: "uuid", name: "John", role: "student", email: "john@uni.edu" }

// Store user object in browser storage
auth.setUser(user)
// Persists user data across page refreshes

// Check if user is logged in
auth.isAuthenticated()
// Returns: true if token AND user exist, false otherwise

// Validate token with backend
await auth.validateSession()
// Makes POST to /api/auth/validate
// Returns: true if token valid, false if invalid

// Redirect based on user role
auth.redirectToDashboard()
// Redirects to /student-dashboard.html or /faculty-dashboard.html or /admin-dashboard.html

// Logout user
auth.logout(redirect = true)
// Clears localStorage
// Optionally redirects to login.html

// Fetch with automatic token injection
await fetchAPI('/endpoint', { method: 'POST', body: JSON.stringify(data) })
// Automatically adds: Authorization: Bearer <token>
// Auto-logout if 401 response

// Show toast notification
showToast('Success!', 'success')
showToast('Error!', 'error')
showToast('Info', 'info')

// Show loading state on button
const original = showLoading(buttonElement)
// Button text becomes spinner

// Restore button to original state
hideLoading(buttonElement, original)
// Button text restored
```

### 2. login.js (Login Flow)

**What Happens When Page Loads**:

```javascript
// 1. Check if already logged in
if (auth.isAuthenticated()) {
  // 2. Validate token with backend
  const isValid = await auth.validateSession();
  if (isValid) {
    // 3. Redirect to dashboard (token is still good)
    auth.redirectToDashboard();
    return;  // Stop here, don't show form
  }
  // If invalid, continue to show login form
}

// 4. Show login form if not authenticated
// 5. Wait for user to submit form
```

**What Happens When User Clicks "Sign In"**:

```javascript
// 1. Prevent form default submission
e.preventDefault();

// 2. Get form values
email = "john@university.edu"
password = "Test@123456"

// 3. Validate inputs
if (!email || !password) {
  showToast('Please fill in all fields', 'error');
  return;
}

// 4. Show loading state
const original = showLoading(loginBtn);

// 5. Send to backend
const response = await fetchAPI('/auth/login', {
  method: 'POST',
  body: JSON.stringify({ email, password })
});

// 6. Backend responds with:
// {
//   success: true,
//   data: {
//     token: "eyJhbGciOiJIUzI1NiIs...",
//     user: { id: "uuid", name: "John", role: "student", ... }
//   }
// }

// 7. Store token and user
auth.setToken(response.data.token);
auth.setUser(response.data.user);

// 8. Show success message
showToast('Login successful!', 'success');

// 9. Redirect to dashboard
auth.redirectToDashboard();
// Becomes: /student-dashboard.html
```

**Error Handling**:

```javascript
// If email/password invalid:
showToast('Invalid credentials', 'error');
hideLoading(loginBtn, originalContent);

// If network error:
showToast('Network error. Please try again.', 'error');
hideLoading(loginBtn, originalContent);

// If server error:
showToast('Server error. Please try again later.', 'error');
hideLoading(loginBtn, originalContent);
```

### 3. register.js (Registration Flow)

**What Happens When Page Loads**:

```javascript
// 1. Check if already logged in
if (auth.isAuthenticated()) {
  // 2. If yes, redirect to dashboard
  auth.redirectToDashboard();
  return;  // Don't show registration form
}

// 3. Show registration form
```

**What Happens When User Selects Role**:

```javascript
// When user changes role dropdown:
roleSelect.addEventListener('change', (e) => {
  const role = e.target.value;
  
  // Show only relevant fields
  if (role === 'student') {
    document.getElementById('studentFields').style.display = 'grid';
    document.getElementById('facultyFields').style.display = 'none';
    document.getElementById('adminFields').style.display = 'none';
  }
  else if (role === 'faculty') {
    document.getElementById('studentFields').style.display = 'none';
    document.getElementById('facultyFields').style.display = 'block';
    document.getElementById('adminFields').style.display = 'none';
  }
  else if (role === 'admin') {
    document.getElementById('studentFields').style.display = 'none';
    document.getElementById('facultyFields').style.display = 'none';
    document.getElementById('adminFields').style.display = 'block';
  }
});
```

**What Happens When User Clicks "Create Account"**:

```javascript
// 1. Get common fields
name = "John Doe"
email = "john@university.edu"
password = "Test@123456"
confirmPassword = "Test@123456"
role = "student"
department = "Computer Science"
phoneNumber = "9876543210"

// 2. Validate common fields
if (!name || !email || !password || !confirmPassword || !role) {
  showToast('Please fill in all required fields', 'error');
  return;
}

// 3. Validate passwords match
if (password !== confirmPassword) {
  showToast('Passwords do not match', 'error');
  return;
}

// 4. Validate password length
if (password.length < 6) {
  showToast('Password must be at least 6 characters', 'error');
  return;
}

// 5. If student, validate student fields
if (role === 'student') {
  studentId = "CS-2024-0001"
  year = 1
  section = "A"
  parentContact = "9988776655"
  
  if (!studentId || !year || !section || !parentContact) {
    showToast('Please fill in all student fields', 'error');
    return;
  }
}

// 6. Build request body
const requestBody = {
  name, email, password, role,
  department, phoneNumber,
  studentId, year, section, parentContact  // If student
};

// 7. Show loading state
const original = showLoading(registerBtn);

// 8. Send to backend
const response = await fetchAPI('/auth/register', {
  method: 'POST',
  body: JSON.stringify(requestBody)
});

// 9. Backend responds with:
// {
//   success: true,
//   message: 'Registration successful',
//   data: {
//     token: "eyJhbGciOiJIUzI1NiIs...",
//     user: { id: "uuid", name: "John", role: "student", ... }
//   }
// }

// 10. Store token and user
auth.setToken(response.data.token);
auth.setUser(response.data.user);

// 11. Show success message
showToast('Registration successful!', 'success');

// 12. Redirect to dashboard
auth.redirectToDashboard();
// Becomes: /student-dashboard.html
```

### 4. routes/auth.js (Backend Authentication)

**POST /api/auth/register**:

```
Request:
{
  name: "John Doe",
  email: "john@university.edu",
  password: "Test@123456",
  role: "student",
  department: "Computer Science",
  phoneNumber: "9876543210",
  studentId: "CS-2024-0001",
  year: 1,
  section: "A",
  parentContact: "9988776655"
}

Processing:
1. Validate all required fields present
2. Validate role is valid (student/faculty/admin)
3. Validate role-specific fields
4. Check if email already registered
5. Check if student ID already exists
6. Hash password using bcryptjs
7. Save user to database
8. Generate JWT token (expires in 7 days)
9. Remove password from response

Response (201 Created):
{
  success: true,
  message: "Registration successful",
  data: {
    user: {
      id: "uuid-1234",
      name: "John Doe",
      email: "john@university.edu",
      role: "student",
      department: "Computer Science",
      phone: "9876543210",
      studentId: "CS-2024-0001",
      semester: 1,
      parentPhone: "9988776655"
      // NOTE: password NOT included
    },
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}

Error Responses:
400: "Email already registered"
400: "Student ID already exists"
400: "Please provide all required fields"
500: "Registration failed"
```

**POST /api/auth/login**:

```
Request:
{
  email: "john@university.edu",
  password: "Test@123456"
}

Processing:
1. Validate email and password provided
2. Find user by email
3. Check user exists
4. Check user account is active
5. Verify password (bcryptjs secure comparison)
6. Generate JWT token (expires in 7 days)
7. Remove password from response

Response (200 OK):
{
  success: true,
  message: "Login successful",
  data: {
    user: {
      id: "uuid-1234",
      name: "John Doe",
      email: "john@university.edu",
      role: "student",
      // ... user data (NO password)
    },
    token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}

Error Responses:
400: "Please provide email and password"
401: "Invalid credentials" (email or password wrong)
401: "Account is deactivated"
500: "Login failed"
```

**POST /api/auth/validate**:

```
Request:
{
  token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Processing:
1. Check token provided
2. Verify JWT signature
3. Decode token to get userId
4. Find user in database
5. Check user account is active
6. Remove password from response

Response (200 OK):
{
  success: true,
  message: "Token is valid",
  data: {
    user: {
      id: "uuid-1234",
      name: "John Doe",
      email: "john@university.edu",
      role: "student",
      // ... user data (NO password)
    }
  }
}

Error Responses:
400: "Token is required"
401: "Invalid or expired token"
401: "User not found"
```

### 5. middleware/auth.js (Request Authentication)

**verifyToken Middleware**:

```
When a protected API is called:

1. Request comes with Authorization header:
   Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

2. middleware/auth.js extracts token:
   const token = req.headers.authorization?.split(' ')[1];
   // Splits by space, takes second part [1]
   // Now has: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

3. Verifies JWT signature:
   const decoded = jwt.verify(token, JWT_SECRET);
   // If signature invalid → 401 error

4. Extracts userId and role:
   req.userId = decoded.userId;
   req.userRole = decoded.role;

5. Calls next() to continue to route handler
```

**authorize Middleware**:

```
Used on protected routes to check role:

router.get('/leaves', verifyToken, authorize(['student']), (req, res) => {
  // Only students can access this route
});

If user is not student role → 403 Forbidden
If user is student → request continues
```

---

## API ENDPOINTS REFERENCE

### Authentication Endpoints

#### 1. Register New User
```
POST /api/auth/register

Request Headers:
Content-Type: application/json

Request Body:
{
  "name": "John Doe",
  "email": "john@university.edu",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123",
  "role": "student",
  "department": "Computer Science",
  "phoneNumber": "9876543210",
  
  // If student:
  "studentId": "CS-2024-0001",
  "year": 1,
  "section": "A",
  "parentContact": "9988776655"
  
  // If faculty:
  "facultyId": "FAC-2024-001"
  
  // If admin:
  "adminId": "ADM-2024-001"
}

Success Response (201 Created):
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": { id, name, email, role, ... },
    "token": "eyJhbGciOiJIUzI1NiI..."
  }
}

Error Responses:
400: "Email already registered"
400: "Student ID already exists"
400: "Please provide all required fields"
400: "Students must provide studentId, year, section, and parentContact"
```

#### 2. Login User
```
POST /api/auth/login

Request Headers:
Content-Type: application/json

Request Body:
{
  "email": "john@university.edu",
  "password": "SecurePass123"
}

Success Response (200 OK):
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { id, name, email, role, ... },
    "token": "eyJhbGciOiJIUzI1NiI..."
  }
}

Error Responses:
400: "Please provide email and password"
401: "Invalid credentials"
401: "Account is deactivated. Please contact admin."
```

#### 3. Validate Token
```
POST /api/auth/validate

Request Headers:
Content-Type: application/json

Request Body:
{
  "token": "eyJhbGciOiJIUzI1NiI..."
}

Success Response (200 OK):
{
  "success": true,
  "message": "Token is valid",
  "data": {
    "user": { id, name, email, role, ... }
  }
}

Error Responses:
400: "Token is required"
401: "Invalid or expired token"
```

---

## FRONTEND INTEGRATION

### Using fetchAPI for Protected Routes

```javascript
// Automatically includes token in Authorization header

// GET request
const data = await fetchAPI('/student/leaves');

// POST request
const result = await fetchAPI('/student/apply-leave', {
  method: 'POST',
  body: JSON.stringify({
    startDate: '2024-02-01',
    endDate: '2024-02-05',
    reason: 'Personal leave'
  })
});

// PUT request
const updated = await fetchAPI('/student/profile', {
  method: 'PUT',
  body: JSON.stringify({
    name: 'Jane Doe',
    phone: '1234567890'
  })
});
```

### Handling Authentication Errors

```javascript
try {
  const data = await fetchAPI('/student/leaves');
  // Use data...
} catch (error) {
  // fetchAPI automatically handles 401 and logs out user
  // You just need to handle the error message
  console.error(error.message);
  // "Invalid credentials" or "Token expired" etc.
}
```

### Redirects Based on Role

```javascript
// In dashboards, logged-in users are redirected based on their role
// After login, auth.redirectToDashboard() is called which does:

const user = auth.getUser();
// user.role is one of: "student", "faculty", "admin"

if (user.role === 'student') {
  window.location.href = '/student-dashboard.html';
}
else if (user.role === 'faculty') {
  window.location.href = '/faculty-dashboard.html';
}
else if (user.role === 'admin') {
  window.location.href = '/admin-dashboard.html';
}
```

---

## BACKEND IMPLEMENTATION

### User Model (models/User.js)

```javascript
class User {
  // Create new user
  static async create(userData) {
    // Password is automatically hashed using bcryptjs
    // Saved to database with UUID
    return user;
  }

  // Find user by email
  static async findByEmail(email) {
    // Returns user object including hashed password
    return user;
  }

  // Find user by ID
  static async findById(userId) {
    return user;
  }

  // Find user by student ID
  static async findByStudentId(studentId) {
    return user;
  }

  // Compare password (bcryptjs timing-safe comparison)
  static async comparePassword(plainPassword, hashedPassword) {
    // Returns true if passwords match
    return isValid;
  }

  // Update user
  static async update(userId, updates) {
    // If password included, it's hashed
    return updatedUser;
  }
}
```

### Protected Routes Example

```javascript
// routes/student.js
const express = require('express');
const { verifyToken, authorize } = require('../middleware/auth');

const router = express.Router();

// This route is protected - only authenticated students can access
router.get('/leaves', verifyToken, authorize(['student']), async (req, res) => {
  // req.userId is automatically set by middleware
  const userId = req.userId;
  
  // Fetch only this student's leaves
  const leaves = await Leave.findByUserId(userId);
  
  res.json({
    success: true,
    data: leaves
  });
});

// This route is only for admins
router.get('/all-applications', verifyToken, authorize(['admin']), async (req, res) => {
  // Only admins can access this
  const applications = await Leave.findAll();
  
  res.json({
    success: true,
    data: applications
  });
});

module.exports = router;
```

---

## DATABASE SCHEMA

### Users Table

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,                    -- UUID
  name TEXT NOT NULL,                     -- User's full name
  email TEXT NOT NULL UNIQUE,             -- University email (unique)
  password TEXT NOT NULL,                 -- Hashed password
  role TEXT NOT NULL,                     -- 'student', 'faculty', 'admin'
  department TEXT,                        -- Department/Faculty
  phone TEXT,                             -- Phone number
  studentId TEXT UNIQUE,                  -- For students (unique)
  semester INTEGER,                       -- For students
  parentPhone TEXT,                       -- For students
  facultyId TEXT UNIQUE,                  -- For faculty
  adminId TEXT UNIQUE,                    -- For admins
  address TEXT,                           -- Address
  isActive INTEGER DEFAULT 1,             -- 1 = active, 0 = deactivated
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

Example Row:
| id | name | email | password | role | department | phone | studentId | isActive |
|----|------|-------|----------|------|------------|-------|-----------|----------|
| uuid-1234 | John Doe | john@uni.edu | $2a$10$hash... | student | CS | 9876543210 | CS-2024-0001 | 1 |
```

---

## SECURITY FEATURES

### 1. Password Hashing

```javascript
// Frontend
const password = "MyPassword123";

// → Sent to backend over HTTPS

// Backend (models/User.js)
const hashedPassword = await bcrypt.hash(password, 10);
// $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36XQuvKO

// Stored in database (never plaintext)

// When logging in
const passwordCorrect = await bcrypt.compare(
  userEnteredPassword,
  hashedPasswordFromDatabase
);
// Returns true only if passwords match (timing-safe)
```

### 2. JWT Token

```javascript
// Generated on successful login/register
const token = jwt.sign(
  { userId: "uuid-1234", role: "student" },
  "your-secret-key",
  { expiresIn: "7d" }
);

// Token looks like:
// eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1dWlkLTEyMzQiLCJyb2xlIjoic3R1ZGVudCIsImlhdCI6MTcwNzE3Njc5MSwiZXhwIjoxNzA3NzgxNTkxfQ.signature...

// Three parts separated by dots:
// 1. Header (algorithm, type)
// 2. Payload (userId, role, exp)
// 3. Signature (validates token hasn't been tampered with)
```

### 3. Token Expiration

```javascript
// Tokens expire after 7 days
// After 7 days, user must login again
// On /api/auth/validate, expired tokens are rejected with 401

// Future: Implement refresh tokens for seamless login
```

### 4. Role-Based Access Control

```javascript
// Different routes for different roles

// Only students
router.get('/student/leaves', verifyToken, authorize(['student']), handler);

// Only faculty
router.post('/faculty/approve/:id', verifyToken, authorize(['faculty']), handler);

// Only admins
router.delete('/admin/user/:id', verifyToken, authorize(['admin']), handler);

// If user tries to access route they don't have permission for:
// Response: 403 Forbidden
```

### 5. Duplicate Prevention

```javascript
// Can't register with same email twice
const existingUser = await User.findByEmail(email);
if (existingUser) {
  return res.status(400).json({ error: 'Email already registered' });
}

// Can't register with same student ID twice
const existingStudent = await User.findByStudentId(studentId);
if (existingStudent) {
  return res.status(400).json({ error: 'Student ID already exists' });
}
```

---

## TESTING GUIDE

### Manual Testing Checklist

```
REGISTRATION TESTS:
☐ Register with valid student data
☐ Register with valid faculty data
☐ Register with valid admin data
☐ Duplicate email shows error
☐ Duplicate student ID shows error
☐ Password mismatch shows error
☐ Short password shows error
☐ Empty fields show error
☐ After registration, auto-logged in
☐ After registration, redirects to dashboard

LOGIN TESTS:
☐ Login with valid credentials
☐ Invalid email shows error
☐ Invalid password shows error
☐ Empty fields show error
☐ Multiple logins work
☐ After login, redirects to dashboard
☐ Token stored in localStorage

SESSION TESTS:
☐ Refresh page doesn't log out
☐ Close browser and reopen (logs out)
☐ Access dashboard without login redirects to login
☐ Logout clears session
☐ API call without token fails with 401
☐ API call with invalid token fails with 401
☐ API call with valid token succeeds

SECURITY TESTS:
☐ Password is hashed in database (not plaintext)
☐ Password not returned in API response
☐ 401 on invalid token
☐ 403 on unauthorized role
☐ Generic error messages (no email enumeration)
☐ Account status checked on login
☐ Deactivated account can't login
```

---

## TROUBLESHOOTING

### Issue: Login button doesn't work

```
Possible causes:
1. Form validation failing
   → Check browser console for error messages
   → Verify email and password fields are filled

2. API endpoint not responding
   → Check server is running: npm start
   → Check server logs for errors
   → Verify port 5000 is open

3. localStorage disabled
   → Check browser privacy settings
   → localStorage must be enabled

Solution:
1. Open browser DevTools (F12)
2. Check Console tab for errors
3. Check Network tab to see API request
4. Check server logs
```

### Issue: After login, page shows nothing

```
Possible causes:
1. Dashboard file not loading
   → Check student-dashboard.html exists
   → Check file path is correct

2. JavaScript errors
   → Open DevTools Console (F12)
   → Check for red error messages

3. localStorage not working
   → Check browser settings allow localStorage
   → Clear localStorage and try again

Solution:
1. Open browser DevTools (F12)
2. Check Console for errors
3. Check Network tab for 404 errors
4. Verify file paths in HTML
```

### Issue: Token not being sent to API

```
Possible causes:
1. Not using fetchAPI()
   → Make sure you use fetchAPI() instead of fetch()
   → fetchAPI() automatically adds token

2. fetchAPI() not defined
   → Verify auth-utils.js is loaded
   → Check <script src="js/auth-utils.js"></script> in HTML

Solution:
// RIGHT - uses fetchAPI()
const data = await fetchAPI('/api/student/leaves');

// WRONG - uses fetch() directly
const data = await fetch('/api/student/leaves');

// RIGHT - ensure auth-utils.js is loaded
<script src="js/auth-utils.js"></script>
<script src="js/student-dashboard.js"></script>
```

### Issue: 401 Unauthorized on API calls

```
Possible causes:
1. Token is expired
   → Token expires after 7 days
   → User needs to login again

2. Token is invalid/malformed
   → Token corrupted somehow
   → Clear localStorage and login again

3. Token not being sent
   → Verify using fetchAPI() not fetch()
   → Check Authorization header in Network tab

Solution:
1. Clear localStorage:
   localStorage.clear();

2. Logout and login again:
   auth.logout(); // Go to login page

3. Check if token is valid:
   const token = auth.getToken();
   console.log(token); // Should be long JWT string
```

---

**Report Date**: February 5, 2026  
**Status**: ✅ COMPLETE  
**Version**: 1.0.0

