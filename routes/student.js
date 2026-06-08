const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const Leave = require('../models/Leave');
const User = require('../models/User');
const { verifyToken, authorize } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/leave-documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'leave-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only images and documents (PDF, DOC, DOCX) are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: fileFilter
});

// @route   POST /api/student/apply-leave
// @desc    Apply for new leave
// @access  Private (Student only)
router.post('/apply-leave', verifyToken, authorize('student'), upload.single('document'), async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;
    const student = req.user;

    // Validation
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        error: 'Please provide all required fields'
      });
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start > end) {
      return res.status(400).json({
        success: false,
        error: 'End date must be after start date'
      });
    }

    // Create leave application
    const leave = new Leave({
      student: student._id,
      studentId: student.studentId,
      studentName: student.name,
      department: student.department,
      year: student.year,
      section: student.section,
      leaveType,
      startDate: start,
      endDate: end,
      reason,
      document: req.file ? {
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : undefined
    });

    await leave.save();

    // Emit Socket.IO event for real-time update
    const io = req.app.get('io');
    io.to('student-' + student._id).emit('leave_applied', {
      leave: leave.toObject()
    });
    io.to('faculty').emit('new_leave_application', {
      leave: leave.toObject()
    });
    io.to('admin').emit('new_leave_application', {
      leave: leave.toObject()
    });

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: leave
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit leave application'
    });
  }
});

// @route   GET /api/student/leaves
// @desc    Get all leaves for logged-in student
// @access  Private (Student only)
router.get('/leaves', verifyToken, authorize('student'), async (req, res) => {
  try {
    const leaves = await Leave.find({ student: req.userId })
      .sort({ createdAt: -1 })
      .populate('reviewedBy', 'name facultyId');

    res.json({
      success: true,
      data: leaves,
      count: leaves.length
    });
  } catch (error) {
    console.error('Get leaves error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaves'
    });
  }
});

// @route   GET /api/student/leaves/recent
// @desc    Get recent 5 leave applications
// @access  Private (Student only)
router.get('/leaves/recent', verifyToken, authorize('student'), async (req, res) => {
  try {
    const leaves = await Leave.find({ student: req.userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('reviewedBy', 'name facultyId');

    res.json({
      success: true,
      data: leaves,
      count: leaves.length
    });
  } catch (error) {
    console.error('Get recent leaves error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent leaves'
    });
  }
});

// @route   GET /api/student/leaves/summary
// @desc    Get leave statistics summary
// @access  Private (Student only)
router.get('/leaves/summary', verifyToken, authorize('student'), async (req, res) => {
  try {
    const studentId = req.userId;

    const [total, approved, pending, rejected] = await Promise.all([
      Leave.countDocuments({ student: studentId }),
      Leave.countDocuments({ student: studentId, status: 'Approved' }),
      Leave.countDocuments({ student: studentId, status: 'Pending' }),
      Leave.countDocuments({ student: studentId, status: 'Rejected' })
    ]);

    res.json({
      success: true,
      data: {
        totalLeaves: total,
        approvedCount: approved,
        pendingCount: pending,
        rejectedCount: rejected
      }
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch summary'
    });
  }
});

// @route   GET /api/student/leaves/:id
// @desc    Get single leave application
// @access  Private (Student only)
router.get('/leaves/:id', verifyToken, authorize('student'), async (req, res) => {
  try {
    const leave = await Leave.findOne({
      _id: req.params.id,
      student: req.userId
    }).populate('reviewedBy', 'name facultyId');

    if (!leave) {
      return res.status(404).json({
        success: false,
        error: 'Leave application not found'
      });
    }

    res.json({
      success: true,
      data: leave
    });
  } catch (error) {
    console.error('Get leave error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leave application'
    });
  }
});

// @route   GET /api/student/profile
// @desc    Get student profile
// @access  Private (Student only)
router.get('/profile', verifyToken, authorize('student'), async (req, res) => {
  try {
    const student = await User.findById(req.userId);
    
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile'
    });
  }
});

// @route   PUT /api/student/profile
// @desc    Update student profile
// @access  Private (Student only)
router.put('/profile', verifyToken, authorize('student'), async (req, res) => {
  try {
    const { name, phoneNumber, parentContact } = req.body;
    
    const student = await User.findById(req.userId);
    
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    // Update allowed fields
    if (name) student.name = name;
    if (phoneNumber) student.phoneNumber = phoneNumber;
    if (parentContact) student.parentContact = parentContact;

    await student.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: student
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// @route   GET /api/student/leaves/stats
// @desc    Get leave statistics for dashboard
// @access  Private (Student only)
router.get('/leaves/stats', verifyToken, authorize('student'), async (req, res) => {
  try {
    const leaves = await Leave.findByStudentId(req.user.studentId);
    
    const totalLeaves = leaves.length;
    const approvedCount = leaves.filter(l => l.status === 'approved').length;
    const pendingCount = leaves.filter(l => l.status === 'pending').length;
    const rejectedCount = leaves.filter(l => l.status === 'rejected').length;

    res.json({
      success: true,
      data: {
        totalLeaves,
        approvedCount,
        pendingCount,
        rejectedCount
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics'
    });
  }
});

// @route   GET /api/student/notifications
// @desc    Get all notifications for student
// @access  Private (Student only)
router.get('/notifications', verifyToken, authorize('student'), async (req, res) => {
  try {
    const db = require('../config/database').getDB();
    const result = db.exec(
      'SELECT * FROM notifications WHERE recipientId = ? ORDER BY createdAt DESC LIMIT 50',
      [req.user.id]
    );

    const notifications = result.length > 0 ? result[0].values.map(row => ({
      id: row[0],
      recipientId: row[1],
      title: row[2],
      message: row[3],
      type: row[4],
      leaveId: row[5],
      isRead: row[6] === 1,
      createdAt: row[7]
    })) : [];

    res.json({
      success: true,
      data: notifications
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notifications'
    });
  }
});

// @route   PUT /api/student/notifications/:id/read
// @desc    Mark notification as read
// @access  Private (Student only)
router.put('/notifications/:id/read', verifyToken, authorize('student'), async (req, res) => {
  try {
    const db = require('../config/database').getDB();
    const { saveDatabase } = require('../config/database');
    
    db.run(
      'UPDATE notifications SET isRead = 1 WHERE id = ? AND recipientId = ?',
      [req.params.id, req.user.id]
    );
    saveDatabase();

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Mark notification error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update notification'
    });
  }
});

// @route   PUT /api/student/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private (Student only)
router.put('/notifications/read-all', verifyToken, authorize('student'), async (req, res) => {
  try {
    const db = require('../config/database').getDB();
    const { saveDatabase } = require('../config/database');
    
    db.run(
      'UPDATE notifications SET isRead = 1 WHERE recipientId = ?',
      [req.user.id]
    );
    saveDatabase();

    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Mark all notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update notifications'
    });
  }
});

// @route   POST /api/student/change-password
// @desc    Change student password
// @access  Private (Student only)
router.post('/change-password', verifyToken, authorize('student'), async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Current and new passwords are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters'
      });
    }

    const student = await User.findById(req.user.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, student.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    // Update password
    await User.update(req.user.id, { password: newPassword });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password'
    });
  }
});

// @route   PUT /api/student/profile
// @desc    Update student profile (contact info)
// @access  Private (Student only)
router.put('/profile', verifyToken, authorize('student'), async (req, res) => {
  try {
    const { phone, parentPhone } = req.body;

    const student = await User.findById(req.user.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    // Update fields
    const updateData = {};
    if (phone) updateData.phone = phone;
    if (parentPhone) updateData.parentPhone = parentPhone;

    await User.update(req.user.id, updateData);

    res.json({
      success: true,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

// @route   GET /api/student/leaves/:id
// @desc    Get specific leave application
// @access  Private (Student only)
router.get('/leaves/:id', verifyToken, authorize('student'), async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);

    if (!leave || leave.studentId !== req.user.studentId) {
      return res.status(404).json({
        success: false,
        error: 'Leave application not found'
      });
    }

    res.json({
      success: true,
      data: leave
    });
  } catch (error) {
    console.error('Get leave error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leave application'
    });
  }
});

module.exports = router;
