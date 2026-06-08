# Student Leave Application System - Setup Guide

## Backend Setup

The backend is built using **Node.js + Express** with mock data for testing.

### Installation

1. Install dependencies:
```bash
npm install
```

### Running the Backend

Start the backend server:
```bash
node server.js
```

The server will run on `http://localhost:5000`

### API Endpoints

#### Get All Leaves
```
GET /api/student/leaves
```
Returns all leave applications for the logged-in student.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "applicationId": "L-1001",
      "studentId": "CS-2024-0012",
      "leaveType": "Medical Leave",
      "startDate": "2024-01-08",
      "endDate": "2024-01-10",
      "reason": "Fever and medical consultation",
      "status": "Approved",
      "createdAt": "2024-01-05T10:30:00Z"
    }
  ],
  "count": 12
}
```

#### Get Recent Applications (Last 5)
```
GET /api/student/leaves/recent
```
Returns the 5 most recently created leave applications.

#### Get Leave Summary
```
GET /api/student/leaves/summary
```
Returns statistics about the leave applications.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalLeaves": 12,
    "approvedCount": 8,
    "pendingCount": 2,
    "rejectedCount": 2
  }
}
```

#### Get Single Leave Application
```
GET /api/student/leaves/:applicationId
```
Returns a specific leave application by ID.

---

## Frontend Setup

### Running the Frontend

The frontend is served using Python's built-in HTTP server.

1. Start the HTTP server (already running):
```bash
python -m http.server 8000
```

2. Open the browser and navigate to:
```
http://localhost:8000/student-dashboard.html
```

### Features

- **Summary Cards**: Display total, approved, pending, and rejected leave counts
- **Recent Applications Table**: Shows the 5 most recent leave applications
- **Dynamic Content**: All data is fetched from the backend API
- **Loading States**: Shows loading indicators while fetching data
- **Error Handling**: Displays user-friendly error messages if the backend is unavailable

### JavaScript Files

- `js/student-dashboard.js` - Main dashboard functionality

### Key Functions

- `populateSummary()` - Fetches and displays leave statistics
- `populateRecentApplications()` - Fetches and displays recent applications
- `formatDate(dateString)` - Formats dates for display
- `getLeaveTypeColor(leaveType)` - Returns color class for leave types
- `getStatusBadgeClass(status)` - Returns badge styling for status

---

## Testing the Integration

1. Ensure the Node.js backend is running on port 5000
2. Ensure the HTTP server is running on port 8000
3. Open `http://localhost:8000/student-dashboard.html` in your browser
4. The dashboard should display:
   - 12 total leaves
   - 8 approved leaves
   - 2 pending leaves
   - 2 rejected leaves
   - Recent applications table with 5 most recent applications

---

## Mock Data

The backend includes mock data for testing:
- 12 sample leave applications
- Various leave types: Medical Leave, Casual Leave, Exam Leave, Special Leave
- Different statuses: Approved, Pending, Rejected
- Student ID: `CS-2024-0012`

---

## Future Enhancements

- [ ] Connect to real database (MongoDB/PostgreSQL)
- [ ] Implement JWT authentication
- [ ] Add pagination for leave history
- [ ] Create application detail view page
- [ ] Add leave creation/modification endpoints
- [ ] Implement admin approval workflow
