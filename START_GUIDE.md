# 🎓 Online Student Leave Application System - START GUIDE

## ✅ SYSTEM COMPLETE - READY TO RUN

### Tech Stack Implemented:
- ✅ **Backend:** Node.js + Express.js
- ✅ **Database:** MongoDB with Mongoose
- ✅ **Authentication:** JWT with bcrypt password hashing
- ✅ **Real-time:** Socket.IO for instant updates
- ✅ **File Upload:** Multer for document uploads
- ✅ **Frontend:** HTML, CSS (Tailwind), JavaScript

---

## 🚀 QUICK START (3 Steps)

### Step 1: Start MongoDB

```powershell
# Make sure MongoDB is installed and start it
mongod --dbpath="C:\data\db"

# OR if MongoDB is running as a service, it should already be running
```

### Step 2: Start Backend Server

```powershell
cd "e:\project\Online Student Leave Application System"
node server.js
```

**Expected Output:**
```
✅ MongoDB Connected Successfully
╔════════════════════════════════════════════╗
║  🎓 Student Leave Application System      ║
║  ✅ Server running on port 5000            ║
║  📡 Socket.IO enabled                      ║
║  🔗 http://localhost:5000                  ║
╚════════════════════════════════════════════╝
```

### Step 3: Start Frontend Server

**Open a NEW terminal and run:**

```powershell
cd "e:\project\Online Student Leave Application System"
python -m http.server 8000
```

---

## 🌐 ACCESS THE SYSTEM

### Login Pages:
- **Simple Version:** http://localhost:8000/login-new.html
- **Styled Version:** http://localhost:8000/login.html (update scripts)

### Register Page:
- **Simple Version:** http://localhost:8000/register-new.html
- **Styled Version:** http://localhost:8000/register.html (update scripts)

---

## 👥 USER ROLES & FEATURES

### 🎓 STUDENT
**Features:**
- Apply for leave with document upload
- View dashboard (Total, Approved, Pending, Rejected leaves)
- See leave history
- Real-time status updates
- Profile management

**API Endpoints:**
- POST `/api/student/apply-leave`
- GET `/api/student/leaves/summary`
- GET `/api/student/leaves/recent`
- GET `/api/student/leaves`
- GET `/api/student/leaves/:id`
- GET `/api/student/profile`
- PUT `/api/student/profile`

### 👨‍🏫 FACULTY
**Features:**
- View all pending leave applications
- Approve/Reject leaves with remarks
- View student list
- View student leave history
- Real-time notifications
- Dashboard statistics

**API Endpoints:**
- GET `/api/faculty/pending-leaves`
- GET `/api/faculty/all-applications`
- GET `/api/faculty/leave/:id`
- POST `/api/faculty/approve/:id`
- POST `/api/faculty/reject/:id`
- GET `/api/faculty/students`
- GET `/api/faculty/student/:studentId/leaves`
- GET `/api/faculty/dashboard-stats`

### 👨‍💼 ADMIN (HOD)
**Features:**
- Comprehensive analytics
- Monthly leave trends
- Leave type distribution
- Department-wise statistics
- User management (activate/deactivate)
- Real-time dashboard
- Export reports

**API Endpoints:**
- GET `/api/admin/analytics`
- GET `/api/admin/users`
- GET `/api/admin/user/:id`
- PUT `/api/admin/user/:id/toggle-active`
- DELETE `/api/admin/user/:id`
- GET `/api/admin/applications`
- GET `/api/admin/reports/export`
- GET `/api/admin/dashboard-stats`

---

## 🔄 REAL-TIME UPDATES (Socket.IO)

### Events Implemented:

**Student Events:**
- `leave_applied` - When student submits leave
- `leave_approved` - When faculty approves
- `leave_rejected` - When faculty rejects

**Faculty Events:**
- `new_leave_application` - New leave submitted

**Admin Events:**
- `new_leave_application` - New leave submitted
- `leave_status_updated` - Status changed

### How It Works:
1. Student submits leave → **Instant update** on student dashboard
2. Faculty gets **real-time notification**
3. Faculty approves/rejects → **Instant update** to student
4. Admin sees **live analytics** without refresh

---

## 📁 PROJECT STRUCTURE

```
e:\project\Online Student Leave Application System\
├── server.js                    # Main Express server
├── package.json                 # Dependencies
├── .env                         # Environment variables
├── config/
│   └── database.js             # MongoDB connection
├── models/
│   ├── User.js                 # User schema (Student/Faculty/Admin)
│   └── Leave.js                # Leave application schema
├── routes/
│   ├── auth.js                 # Login/Register/Validate
│   ├── student.js              # Student endpoints
│   ├── faculty.js              # Faculty endpoints
│   └── admin.js                # Admin endpoints
├── middleware/
│   └── auth.js                 # JWT verification & authorization
├── js/
│   ├── auth-utils.js           # Frontend auth utilities
│   ├── socket-client.js        # Socket.IO client
│   ├── login.js                # Login page logic
│   ├── register.js             # Register page logic
│   ├── student-dashboard.js    # Student dashboard
│   ├── student-apply-leave.js  # Apply leave form
│   ├── faculty-dashboard.js    # Faculty dashboard
│   └── admin-dashboard.js      # Admin dashboard
├── uploads/                     # File uploads directory
├── login-new.html              # Simple login page
├── register-new.html           # Simple register page
└── (other existing HTML files)
```

---

## 🔐 AUTHENTICATION FLOW

### Registration:
1. User fills registration form
2. Role-specific fields shown dynamically
3. Password hashed with bcrypt (10 salt rounds)
4. JWT token generated (7-day expiry)
5. Token stored in localStorage
6. Redirected to role-specific dashboard

### Login:
1. User enters email & password
2. Backend verifies credentials
3. JWT token generated with userId & role
4. Token stored in localStorage
5. Socket.IO connection established
6. User joined to role-specific room

### Protected Routes:
- `verifyToken` middleware validates JWT
- `authorize(...roles)` checks user role
- Unauthorized access returns 401/403

---

## 🎯 TESTING WORKFLOW

### 1. Register Users (in order):

**Student:**
```json
{
  "name": "John Student",
  "email": "student@test.com",
  "password": "password123",
  "role": "student",
  "department": "Computer Science",
  "phoneNumber": "1234567890",
  "studentId": "CS-2024-001",
  "year": 3,
  "section": "A",
  "parentContact": "9876543210"
}
```

**Faculty:**
```json
{
  "name": "Jane Faculty",
  "email": "faculty@test.com",
  "password": "password123",
  "role": "faculty",
  "department": "Computer Science",
  "phoneNumber": "2345678901",
  "facultyId": "FAC-2024-001"
}
```

**Admin:**
```json
{
  "name": "Admin HOD",
  "email": "admin@test.com",
  "password": "password123",
  "role": "admin",
  "department": "Computer Science",
  "phoneNumber": "3456789012",
  "adminId": "ADM-2024-001"
}
```

### 2. Test Student Flow:
1. Login as student
2. Go to Apply Leave page
3. Fill form with document (optional)
4. Submit → Dashboard updates **instantly**
5. Check status badge (Pending)

### 3. Test Faculty Flow:
1. Login as faculty (new tab/window)
2. See new application in pending list
3. Click "View" to see details
4. Click "Approve" or "Reject" with remarks
5. Student dashboard updates **in real-time**

### 4. Test Admin Flow:
1. Login as admin
2. View comprehensive analytics
3. See monthly trends chart
4. Check department statistics
5. Manage users (activate/deactivate)

---

## 🐛 TROUBLESHOOTING

### MongoDB Connection Failed:
```powershell
# Start MongoDB service
net start MongoDB

# OR start manually
mongod --dbpath="C:\data\db"
```

### Port 5000 Already in Use:
```powershell
# Kill existing Node process
Get-Process node | Stop-Process -Force

# OR change port in .env file
PORT=5001
```

### Socket.IO Not Connecting:
- Check if backend server is running on port 5000
- Check browser console for connection errors
- Verify CORS settings in server.js

### JWT Token Expired:
- Logout and login again
- Token validity: 7 days (configured in middleware/auth.js)

---

## 📊 DATABASE STRUCTURE

### Collections Created Automatically:

**1. users**
- Students, Faculty, and Admin accounts
- Password hashed with bcrypt
- Indexed on email, studentId, facultyId, adminId

**2. leaves**
- All leave applications
- Indexed on student, status, createdAt
- Auto-generated applicationId

---

## 🔥 FEATURES IMPLEMENTED

### ✅ COMPLETE END-TO-END:
- [x] User registration with role-based fields
- [x] Login with JWT authentication
- [x] Password hashing (bcrypt)
- [x] Role-based authorization
- [x] Student apply leave (with file upload)
- [x] Student dashboard (real-time counts)
- [x] Faculty approve/reject
- [x] Admin analytics & user management
- [x] Socket.IO real-time updates
- [x] MongoDB integration
- [x] Protected API routes
- [x] Error handling
- [x] File upload support
- [x] Toast notifications
- [x] Loading states
- [x] Empty states

### 🎯 REAL-TIME BEHAVIOR:
- ✅ No page refresh needed
- ✅ Instant dashboard updates
- ✅ Live notifications
- ✅ Socket.IO connection per user

---

## 🚀 NEXT STEPS (Optional Enhancements)

1. **Update Existing HTML Pages:**
   - Add script tags to existing styled HTML files
   - Replace inline JavaScript with API calls

2. **Add Features:**
   - Email notifications
   - SMS alerts
   - Calendar view
   - Bulk approve/reject
   - Leave statistics export (PDF)
   - Attendance integration

3. **Production Deployment:**
   - Set strong JWT_SECRET in .env
   - Use MongoDB Atlas (cloud)
   - Add HTTPS
   - Enable rate limiting
   - Add input sanitization

---

## 📝 ENVIRONMENT VARIABLES

**File:** `.env`

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/student_leave_system
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-12345
NODE_ENV=development
```

**Change JWT_SECRET for production!**

---

## 🎓 ACADEMIC PROJECT READY

This system is **fully functional** and demonstrates:

✅ **Full-stack development:** Node.js, Express, MongoDB
✅ **Real-time capabilities:** Socket.IO
✅ **Security:** JWT, bcrypt, role-based access
✅ **File handling:** Multer uploads
✅ **Modern frontend:** Fetch API, ES6+
✅ **Professional architecture:** MVC pattern
✅ **Database design:** Mongoose schemas
✅ **API design:** RESTful endpoints
✅ **Error handling:** Try-catch, validation
✅ **User experience:** Loading states, toasts

**Ready for final year project submission and live demonstration!**

---

## 🎉 YOU'RE DONE!

The system is **complete and functional**. 

Start the servers and test it now! 🚀
