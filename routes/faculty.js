const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');
const User = require('../models/User');
const { verifyToken, authorize } = require('../middleware/auth');

// @route   GET /api/faculty/pending-leaves
// @desc    Get all pending leave applications
// @access  Private (Faculty only)
router.get('/pending-leaves', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const leaves = await Leave.find({ status: 'Pending' })
      .sort({ createdAt: -1 })
      .populate('student', 'name email studentId');

    res.json({
      success: true,
      data: leaves,
      count: leaves.length
    });
  } catch (error) {
    console.error('Get pending leaves error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending leaves'
    });
  }
});

// @route   GET /api/faculty/all-applications
// @desc    Get all leave applications
// @access  Private (Faculty only)
router.get('/all-applications', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const { status } = req.query;
    
    const filter = status && status !== 'All' ? { status } : {};
    
    const leaves = await Leave.find(filter)
      .sort({ createdAt: -1 })
      .populate('student', 'name email studentId')
      .populate('reviewedBy', 'name facultyId');

    res.json({
      success: true,
      data: leaves,
      count: leaves.length
    });
  } catch (error) {
    console.error('Get all applications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch applications'
    });
  }
});

// @route   GET /api/faculty/leave/:id
// @desc    Get single leave application details
// @access  Private (Faculty only)
router.get('/leave/:id', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id)
      .populate('student', 'name email studentId phoneNumber parentContact')
      .populate('reviewedBy', 'name facultyId');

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
    console.error('Get leave details error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leave details'
    });
  }
});

// @route   POST /api/faculty/approve/:id
// @desc    Approve leave application
// @access  Private (Faculty only)
router.post('/approve/:id', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const { remarks } = req.body;
    const leaveId = req.params.id;
    const faculty = req.user;

    const leave = await Leave.findById(leaveId).populate('student');

    if (!leave) {
      return res.status(404).json({
        success: false,
        error: 'Leave application not found'
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        error: 'Leave application has already been processed'
      });
    }

    // Update leave status
    leave.status = 'Approved';
    leave.reviewedBy = faculty._id;
    leave.reviewerName = faculty.name;
    leave.reviewedAt = new Date();
    leave.remarks = remarks || 'Approved';

    await leave.save();

    // Emit Socket.IO event for real-time update
    const io = req.app.get('io');
    io.to('student-' + leave.student._id).emit('leave_approved', {
      leave: leave.toObject()
    });
    io.to('admin').emit('leave_status_updated', {
      leave: leave.toObject()
    });

    res.json({
      success: true,
      message: 'Leave application approved successfully',
      data: leave
    });
  } catch (error) {
    console.error('Approve leave error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to approve leave application'
    });
  }
});

// @route   POST /api/faculty/reject/:id
// @desc    Reject leave application
// @access  Private (Faculty only)
router.post('/reject/:id', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const { remarks } = req.body;
    const leaveId = req.params.id;
    const faculty = req.user;

    if (!remarks || remarks.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a reason for rejection (minimum 5 characters)'
      });
    }

    const leave = await Leave.findById(leaveId).populate('student');

    if (!leave) {
      return res.status(404).json({
        success: false,
        error: 'Leave application not found'
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        error: 'Leave application has already been processed'
      });
    }

    // Update leave status
    leave.status = 'Rejected';
    leave.reviewedBy = faculty._id;
    leave.reviewerName = faculty.name;
    leave.reviewedAt = new Date();
    leave.remarks = remarks;

    await leave.save();

    // Emit Socket.IO event for real-time update
    const io = req.app.get('io');
    io.to('student-' + leave.student._id).emit('leave_rejected', {
      leave: leave.toObject()
    });
    io.to('admin').emit('leave_status_updated', {
      leave: leave.toObject()
    });

    res.json({
      success: true,
      message: 'Leave application rejected',
      data: leave
    });
  } catch (error) {
    console.error('Reject leave error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reject leave application'
    });
  }
});

// @route   GET /api/faculty/students
// @desc    Get all students
// @access  Private (Faculty only)
router.get('/students', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const students = await User.find({ role: 'student', isActive: true })
      .select('-password')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: students,
      count: students.length
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch students'
    });
  }
});

// @route   GET /api/faculty/student/:studentId/leaves
// @desc    Get leave history for specific student
// @access  Private (Faculty only)
router.get('/student/:studentId/leaves', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const student = await User.findOne({ studentId: req.params.studentId });
    
    if (!student) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    const leaves = await Leave.find({ student: student._id })
      .sort({ createdAt: -1 })
      .populate('reviewedBy', 'name facultyId');

    res.json({
      success: true,
      data: leaves,
      count: leaves.length
    });
  } catch (error) {
    console.error('Get student leaves error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch student leaves'
    });
  }
});

// @route   GET /api/faculty/dashboard-stats
// @desc    Get dashboard statistics
// @access  Private (Faculty only)
router.get('/dashboard-stats', verifyToken, authorize('faculty'), async (req, res) => {
  try {
    const [totalApplications, pendingCount, approvedCount, rejectedCount, totalStudents] = await Promise.all([
      Leave.countDocuments(),
      Leave.countDocuments({ status: 'Pending' }),
      Leave.countDocuments({ status: 'Approved' }),
      Leave.countDocuments({ status: 'Rejected' }),
      User.countDocuments({ role: 'student', isActive: true })
    ]);

    res.json({
      success: true,
      data: {
        totalApplications,
        pendingCount,
        approvedCount,
        rejectedCount,
        totalStudents
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard statistics'
    });
  }
});

module.exports = router;
