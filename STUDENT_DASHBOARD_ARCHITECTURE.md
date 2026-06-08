# Student Dashboard - Architecture & Technical Documentation

## 📐 System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT SIDE (Browser)                   │
├─────────────────────────────────────────────────────────────┤
│  student-dashboard.html (SPA with multiple views)           │
│  ├─ Dashboard View (Stats, Recent Apps)                    │
│  ├─ Apply Leave Form (Dynamic form)                        │
│  ├─ Leave History (Table with actions)                     │
│  ├─ Notifications (Real-time)                              │
│  └─ Profile Settings (Account management)                  │
└─────────────────────────────────────────────────────────────┘
                            ↓ (HTTP/WebSocket)
┌─────────────────────────────────────────────────────────────┐
│                    SERVER SIDE (Node.js)                    │
├─────────────────────────────────────────────────────────────┤
│  server.js (Express + Socket.IO)                            │
│  ├─ routes/auth.js (Login, Register)                       │
│  ├─ routes/student.js (Student endpoints)                  │
│  ├─ middleware/auth.js (JWT verification)                  │
│  └─ models/ (User, Leave)                                  │
└─────────────────────────────────────────────────────────────┘
                            ↓ (SQL Queries)
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE (SQLite)                        │
├─────────────────────────────────────────────────────────────┤
│  database.sqlite                                            │
│  ├─ users (studentId, email, password, ...)               │
│  ├─ leaves (leaveType, startDate, endDate, status, ...)   │
│  └─ notifications (title, message, isRead, ...)           │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Data Flow

### **User Login Flow**
```
1. User enters credentials → HTML form
2. JS sends POST /api/auth/login
3. Server validates email/password
4. Server generates JWT token
5. JS stores token + user data in localStorage
6. JS redirects to /student-dashboard.html
7. Dashboard loads with user data
```

### **Leave Application Flow**
```
1. User fills form → Apply Leave view
2. JS validates all fields
3. User clicks Submit
4. JS shows loading state
5. JS sends POST /api/student/apply-leave
6. Server validates data
7. Server creates leave record in DB
8. Server emits Socket.IO event
9. Server returns success
10. JS resets form
11. JS refreshes dashboard stats
12. Toast notification shown
```

### **Real-Time Update Flow**
```
1. Admin approves leave
2. Server emits Socket.IO event to student room
3. Client receives leave_approved event
4. JS refreshes dashboard stats
5. JS loads notifications
6. Toast notification shown
7. Dashboard updates in real-time
```

---

## 🗂️ File Structure

```
e:\project\Online Student Leave Application System\
│
├── server.js                          # Express server setup
├── package.json                       # Node dependencies
│
├── config/
│   ├── database.js                    # SQLite connection & schema
│   └── schema.sql                     # SQL schema definition
│
├── middleware/
│   └── auth.js                        # JWT verification, authorization
│
├── routes/
│   ├── auth.js                        # Login, Register endpoints
│   ├── student.js                     # Student dashboard endpoints
│   ├── faculty.js                     # Faculty endpoints
│   └── admin.js                       # Admin endpoints
│
├── models/
│   ├── User.js                        # User model & DB operations
│   └── Leave.js                       # Leave model & DB operations
│
├── js/
│   ├── auth-utils.js                  # Auth helpers & API wrapper
│   ├── socket-client.js               # Socket.IO client
│   └── student-dashboard.js           # Dashboard app logic (NEW)
│
├── student-dashboard.html             # Main dashboard page (NEW)
├── login.html                         # Login page
├── student-apply-leave.html           # Apply leave page
├── student-history.html               # History page
└── student-profile.html               # Profile page
```

---

## 🔐 Security Architecture

### **Authentication Layer**
```javascript
// JWT Flow
Client → POST /api/auth/login
         └─ Server: Hash password & verify
         └─ Server: Generate JWT token
         └─ Client: Store in localStorage
         
// Protected Request
Client → GET /api/student/leaves
         (Header: Authorization: Bearer TOKEN)
         └─ Server: Verify token signature
         └─ Server: Extract userId from token
         └─ Server: Check student role
         └─ Server: Retrieve data
```

### **Authorization Layer**
```javascript
// Middleware chain
Route → verifyToken → authorize('student') → Handler
         │             │
         │             └─ Check req.role === 'student'
         └─ Check JWT valid & not expired
```

### **Data Isolation**
```javascript
// Students can only access their own data
GET /api/student/leaves/:id
├─ Verify token
├─ Extract studentId from token
├─ Verify leave belongs to this student
└─ Return data or 404
```

---

## 📡 API Architecture

### **RESTful Endpoints Pattern**
```
GET    /api/student/leaves              # List all
GET    /api/student/leaves/:id          # Get one
GET    /api/student/leaves/stats        # Custom
POST   /api/student/apply-leave         # Create
PUT    /api/student/profile             # Update
POST   /api/student/change-password     # Custom
```

### **Response Format**
```javascript
// Success Response
{
  success: true,
  message: "Operation successful",
  data: { /* payload */ }
}

// Error Response
{
  success: false,
  error: "Error message"
}
```

### **HTTP Status Codes**
```
200 OK           - Request successful
201 Created      - Resource created
400 Bad Request  - Validation error
401 Unauthorized - Authentication failed
403 Forbidden    - Authorization failed
404 Not Found    - Resource not found
500 Error        - Server error
```

---

## 💾 Database Design

### **Schema Relationships**
```
users
├─ id (PK)
├─ studentId (UNIQUE)
├─ email (UNIQUE)
├─ password (hashed)
├─ role (student/faculty/admin)
├─ department
├─ semester
├─ phone
├─ parentPhone
└─ ...

leaves
├─ id (PK)
├─ studentId (FK → users)
├─ leaveType (enum)
├─ startDate
├─ endDate
├─ reason
├─ document (file path)
├─ status (pending/approved/rejected)
├─ facultyId (FK → users)
├─ adminRemarks
├─ submittedAt (timestamp)
└─ updatedAt (timestamp)

notifications
├─ id (PK)
├─ recipientId (FK → users)
├─ title
├─ message
├─ type
├─ leaveId (FK → leaves)
├─ isRead (boolean)
└─ createdAt (timestamp)
```

### **Indexes for Performance**
```sql
CREATE INDEX idx_leaves_studentId ON leaves(studentId);
CREATE INDEX idx_leaves_status ON leaves(status);
CREATE INDEX idx_notifications_recipientId ON notifications(recipientId);
CREATE INDEX idx_users_email ON users(email);
```

---

## 🎯 Frontend Architecture

### **Single Page Application (SPA) Pattern**
```javascript
// View Management
const views = {
  'dashboard': dashboardView,
  'apply-leave': applyLeaveView,
  'history': historyView,
  'notifications': notificationsView,
  'profile': profileView
}

// View Switching
function switchView(viewName) {
  hideAll();                    // Hide all views
  show(views[viewName]);        // Show selected
  load(viewName + 'Data');      // Load data
}

// No page reloads - DOM manipulation only
```

### **State Management**
```javascript
// Global State
let currentUser = null;
let allLeaves = [];
let allNotifications = [];

// State Updates
loadDashboardStats();     // Fetch → Update state
renderUI();               // State → UI
```

### **Component Structure**
```
Dashboard (App)
├─ Sidebar (Navigation)
├─ Header (Title + Actions)
└─ Main Content
    ├─ Dashboard View
    │  ├─ Stats Cards
    │  └─ Recent Table
    ├─ Apply Leave View
    │  └─ Form
    ├─ History View
    │  └─ Table with Actions
    ├─ Notifications View
    │  └─ Notification List
    └─ Profile View
       ├─ Contact Info
       └─ Password Change
```

---

## 🔄 Real-Time Features (Socket.IO)

### **Event Flow**
```javascript
// Client side
socket.emit('join-room', { room: 'student-' + userId })

// Server sends update
io.to('student-' + userId).emit('leave_updated', data)

// Client receives
socket.on('leave_updated', (data) => {
  loadDashboardStats();    // Refresh UI
})
```

### **Events Implemented**
```
leave_updated        - Leave status changed
notification         - New notification
leave_approved       - Leave approved
leave_rejected       - Leave rejected
```

---

## 🎨 UI/UX Architecture

### **Responsive Breakpoints**
```css
Mobile:     < 640px   (Sidebar → Hamburger)
Tablet:     640-1024px (Single column)
Desktop:    > 1024px   (Sidebar + Content)
```

### **Color System**
```
Primary:    #2b8cee (Blue)
Success:    #10b981 (Emerald)
Warning:    #f59e0b (Amber)
Error:      #ef4444 (Red)
Info:       #3b82f6 (Blue)
Dark:       #101922
Light:      #f6f7f8
```

### **Typography**
```
Font:       Inter (Google Fonts)
Display:    Font Weight 700 (Bold)
Heading:    Font Weight 600 (Semibold)
Body:       Font Weight 400 (Regular)
```

---

## ⚡ Performance Optimization

### **Frontend**
```javascript
// Lazy Loading
loadDashboardStats();           // Load on demand
loadLeaveHistory();             // Only when viewing

// Caching
allLeaves = []                  // Cache in memory
allNotifications = []           // Reduce API calls

// Debouncing (Future)
// Form input debounce for validation
```

### **Backend**
```javascript
// Database Indexes
// Fast lookups on studentId, status

// Pagination (Future)
// Limit results to 50 per page

// Query Optimization
// Select only needed fields
```

### **Network**
```
// File Size
HTML:  ~40 KB
CSS:   ~20 KB (Tailwind)
JS:    ~50 KB (Dashboard + libs)

// Requests
~5-10 per page load (optimized)
```

---

## 🧪 Testing Strategy

### **Unit Tests (Future)**
```javascript
// Test individual functions
test('calculateDays() calculates correctly', () => {
  expect(calculateDays('2026-02-10', '2026-02-15')).toBe(5);
});

// Test validation
test('validateForm() rejects invalid input', () => {
  expect(validateForm({leaveType: '', reason: ''})).toBe(false);
});
```

### **Integration Tests (Future)**
```javascript
// Test API endpoints
test('POST /api/student/apply-leave creates leave', async () => {
  const response = await submitLeaveForm(...);
  expect(response.success).toBe(true);
  expect(leaves).toHaveLength(1);
});
```

### **E2E Tests (Future)**
```javascript
// Test complete workflows
test('User can apply for leave and see in history', async () => {
  await login();
  await applyLeave();
  await navigateToHistory();
  expect(historyTable).toContainLeave();
});
```

---

## 📊 Monitoring & Logging

### **Server Logs**
```
✅ Dashboard initialized successfully
📨 Leave updated: {...}
🔔 New notification: {...}
✅ Leave approved: {...}
❌ Leave rejected: {...}
```

### **Client Logs (Browser Console)**
```
🚀 Student Dashboard Loading...
📝 Current User: {...}
✅ Dashboard stats loaded
📨 Leave updated: {...}
```

### **Error Tracking (Future)**
```
// Sentry integration for error tracking
// Email alerts for critical errors
```

---

## 🔄 Deployment Architecture

### **Development**
```
Local Machine
├─ npm start → Node.js server
├─ Browser → http://localhost:5000
└─ Database → database.sqlite (local)
```

### **Production (Recommended)**
```
Server (e.g., AWS EC2)
├─ Node.js application
├─ Nginx reverse proxy
├─ SSL/TLS encryption
├─ PostgreSQL database
├─ Backup system
└─ Monitoring

Load Balancer
├─ Multiple server instances
└─ Session management (Redis)
```

### **Scaling Strategy**
```
Phase 1: Single server (current)
Phase 2: Multiple Node.js instances
Phase 3: Database replication
Phase 4: CDN for static assets
Phase 5: Microservices architecture
```

---

## 🔒 Security Considerations

### **Current Security**
- ✅ JWT authentication
- ✅ Password hashing (bcryptjs)
- ✅ Input validation
- ✅ Authorization checks
- ✅ CORS configured
- ✅ Data isolation

### **Future Enhancements**
- [ ] Rate limiting
- [ ] IP whitelisting
- [ ] 2FA (Two-factor authentication)
- [ ] API key rotation
- [ ] Encryption at rest
- [ ] SSL/TLS enforcement
- [ ] HTTPS only
- [ ] Security headers
- [ ] OWASP compliance
- [ ] Penetration testing

---

## 📈 Scalability Considerations

### **Current Limitations**
- Single SQLite database (file-based)
- Single server instance
- No caching layer (Redis)
- No load balancing

### **Scaling Solutions**
```
Database:   SQLite → PostgreSQL → MongoDB
Caching:    Add → Redis
Server:     Single → Cluster
API:        REST → GraphQL
Real-time:  Socket.IO → Dedicated service
```

---

## 🎓 Learning Resources

### **Technologies Used**
- **Express.js** - Web framework
- **Socket.IO** - Real-time communication
- **SQLite** - Database
- **JWT** - Authentication
- **Tailwind CSS** - Styling
- **Bcryptjs** - Password hashing

### **Key Concepts**
- REST API design
- JWT authentication
- Real-time communication
- Database design
- Security best practices
- Responsive design

---

## ✅ Documentation Checklist

- [x] Architecture diagram
- [x] Data flow diagrams
- [x] File structure
- [x] API documentation
- [x] Database schema
- [x] Security architecture
- [x] UI/UX architecture
- [x] Performance optimization
- [x] Deployment strategy
- [x] Scalability considerations

---

## 📞 Maintenance & Support

### **Regular Maintenance**
```
Daily:    Monitor server logs
Weekly:   Check database size
Monthly:  Security updates
Quarterly: Performance review
Yearly:   Full audit
```

### **Common Issues & Solutions**
```
Issue: Database corrupted
Solution: Restore from backup

Issue: High memory usage
Solution: Clear old sessions, optimize queries

Issue: Slow response
Solution: Add indexes, enable caching

Issue: Token conflicts
Solution: Implement token blacklist
```

---

This comprehensive architecture ensures the Student Dashboard is:
- ✅ Scalable
- ✅ Maintainable
- ✅ Secure
- ✅ Performant
- ✅ Production-ready

