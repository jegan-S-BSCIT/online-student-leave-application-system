# 🚀 RUN COMMANDS - Quick Reference

## Current Status ✅

- Backend Server: **RUNNING on port 5000**
- Frontend Server: **RUNNING on port 8000**
- Dashboard: **http://localhost:8000/student-dashboard.html**

---

## To Start Fresh

### Terminal 1: Backend Server
```powershell
cd "e:\project\Online Student Leave Application System"
node server.js
```

**Expected Output:**
```
Server running on http://localhost:5000
API endpoints:
  GET /api/student/leaves - Get all leaves
  GET /api/student/leaves/recent - Get last 5 applications
  GET /api/student/leaves/summary - Get leave statistics
  GET /api/student/leaves/:applicationId - Get single application
```

### Terminal 2: Frontend (Already Running)
The HTTP server should already be running. If not:

```powershell
cd "e:\project\Online Student Leave Application System"
python -m http.server 8000
```

### Open Browser
```
http://localhost:8000/student-dashboard.html
```

---

## What You'll See

### Summary Statistics (Real Data)
```
Total Leaves: 12 ✓
Approved: 8 ✓
Pending: 2 ✓
Rejected: 2 ✓
```

### Recent Applications (5 Rows)
```
L-1012 - Casual Leave - Mar 20-21 - Pending
L-1011 - Special Leave - Mar 15-17 - Approved
L-1010 - Medical Leave - Mar 10-12 - Approved
L-1009 - Casual Leave - Mar 05-06 - Pending
L-1008 - Exam Leave - Feb 25-27 - Approved
```

---

## Testing the API

### Test Summary Endpoint
```powershell
# From any terminal
curl http://localhost:5000/api/student/leaves/summary
```

### Test Recent Applications
```powershell
curl http://localhost:5000/api/student/leaves/recent
```

### Test All Leaves
```powershell
curl http://localhost:5000/api/student/leaves
```

---

## Stopping the Servers

### Stop Backend
```
Ctrl+C (in the Node.js terminal)
```

### Stop Frontend
```
Ctrl+C (in the HTTP server terminal)
```

---

## Troubleshooting

### Error: "Cannot find module"
```bash
npm install
```

### Error: "Port 5000 already in use"
- Close other applications using port 5000
- Or change port in server.js

### Error: "Cannot connect to server"
- Verify backend is running: `node server.js`
- Check port 5000 in browser: `http://localhost:5000`

### Dashboard shows "0" for all stats
- Wait 2-3 seconds for API to respond
- Check browser console (F12) for errors
- Refresh page (Ctrl+R)

---

## File Locations

```
Backend:        e:\project\Online Student Leave Application System\server.js
Frontend JS:    e:\project\Online Student Leave Application System\js\student-dashboard.js
HTML:           e:\project\Online Student Leave Application System\student-dashboard.html
```

---

## Documentation

| File | Purpose |
|------|---------|
| QUICK_START.md | 30-second setup |
| BACKEND_SETUP.md | API documentation |
| IMPLEMENTATION_COMPLETE.md | Full implementation guide |
| VERIFICATION.md | Testing results |
| CHECKLIST.md | Requirements checklist |

---

## API Endpoints Reference

| Method | Endpoint | Returns |
|--------|----------|---------|
| GET | /api/student/leaves | All 12 applications |
| GET | /api/student/leaves/recent | Last 5 applications |
| GET | /api/student/leaves/summary | Statistics {total, approved, pending, rejected} |
| GET | /api/student/leaves/:id | Single application by ID |

---

## Browser DevTools

### Check Console (F12)
Should show API responses:
```
GET /api/student/leaves/summary 200 ✓
GET /api/student/leaves/recent 200 ✓
```

### Check Network Tab
Both requests should return status 200 with JSON data.

---

## Current Running Services

✅ Node.js Backend: http://localhost:5000  
✅ HTTP Server: http://localhost:8000  
✅ Dashboard: http://localhost:8000/student-dashboard.html  

All systems operational!

---

**Last Updated:** January 17, 2026  
**Status:** ✅ READY TO RUN
