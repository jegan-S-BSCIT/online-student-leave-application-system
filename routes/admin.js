const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');
const User = require('../models/User');
const { verifyToken, authorize } = require('../middleware/auth');

// @route   GET /api/admin/analytics
// @desc    Get comprehensive analytics
// @access  Private (Admin only)
router.get('/analytics', verifyToken, authorize('admin'), async (req, res) => {
  try {
    // Get current year and month
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Basic counts
    const [
      totalApplications,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalStudents,
      totalFaculty,
      activeUsers
    ] = await Promise.all([
      Leave.countDocuments(),
      Leave.countDocuments({ status: 'Pending' }),
      Leave.countDocuments({ status: 'Approved' }),
      Leave.countDocuments({ status: 'Rejected' }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'faculty' }),
      User.countDocuments({ isActive: true })
    ]);

    // Leave type distribution
    const leaveTypeDistribution = await Leave.aggregate([
      {
        $group: {
          _id: '$leaveType',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          leaveType: '$_id',
          count: 1,
          _id: 0
        }
      }
    ]);

    // Monthly trends (last 6 months)
    const sixMonthsAgo = new Date(currentYear, currentMonth - 5, 1);
    const monthlyTrends = await Leave.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Department-wise statistics
    const departmentStats = await Leave.aggregate([
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] }
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] }
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          department: '$_id',
          total: 1,
          approved: 1,
          pending: 1,
          rejected: 1,
          _id: 0
        }
      }
    ]);

    // Recent activity
    const recentActivity = await Leave.find()
      .sort({ updatedAt: -1 })
      .limit(10)
      .populate('student', 'name studentId')
      .populate('reviewedBy', 'name');

    res.json({
      success: true,
      data: {
        overview: {
          totalApplications,
          pendingCount,
          approvedCount,
          rejectedCount,
          totalStudents,
          totalFaculty,
          activeUsers
        },
        leaveTypeDistribution,
        monthlyTrends,
        departmentStats,
        recentActivity
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch analytics'
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (Admin only)
router.get('/users', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { role, isActive } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users'
    });
  }
});

// @route   GET /api/admin/user/:id
// @desc    Get single user details
// @access  Private (Admin only)
router.get('/user/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Get leave statistics for students
    let leaveStats = null;
    if (user.role === 'student') {
      const [total, approved, pending, rejected] = await Promise.all([
        Leave.countDocuments({ student: user._id }),
        Leave.countDocuments({ student: user._id, status: 'Approved' }),
        Leave.countDocuments({ student: user._id, status: 'Pending' }),
        Leave.countDocuments({ student: user._id, status: 'Rejected' })
      ]);
      leaveStats = { total, approved, pending, rejected };
    }

    res.json({
      success: true,
      data: {
        user,
        leaveStats
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user details'
    });
  }
});

// @route   PUT /api/admin/user/:id/toggle-active
// @desc    Activate/Deactivate user
// @access  Private (Admin only)
router.put('/user/:id/toggle-active', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.userId.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot deactivate your own account'
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: user
    });
  } catch (error) {
    console.error('Toggle user active error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update user status'
    });
  }
});

// @route   DELETE /api/admin/user/:id
// @desc    Delete user
// @access  Private (Admin only)
router.delete('/user/:id', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.userId.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete your own account'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete user'
    });
  }
});

// @route   GET /api/admin/applications
// @desc    Get all leave applications with filters
// @access  Private (Admin only)
router.get('/applications', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { status, department, startDate, endDate } = req.query;

    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (department && department !== 'All') filter.department = department;
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const applications = await Leave.find(filter)
      .sort({ createdAt: -1 })
      .populate('student', 'name studentId email')
      .populate('reviewedBy', 'name facultyId');

    res.json({
      success: true,
      data: applications,
      count: applications.length
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch applications'
    });
  }
});

// @route   GET /api/admin/reports/export
// @desc    Export report data
// @access  Private (Admin only)
router.get('/reports/export', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const { type, format } = req.query;

    let data;
    switch (type) {
      case 'leaves':
        data = await Leave.find()
          .populate('student', 'name studentId email department')
          .populate('reviewedBy', 'name facultyId')
          .lean();
        break;
      
      case 'users':
        data = await User.find()
          .select('-password')
          .lean();
        break;
      
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid report type'
        });
    }

    // Return as JSON (CSV conversion can be done on frontend)
    res.json({
      success: true,
      data,
      count: data.length
    });
  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export report'
    });
  }
});

// @route   GET /api/admin/dashboard-stats
// @desc    Get real-time dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard-stats', verifyToken, authorize('admin'), async (req, res) => {
  try {
    const [
      totalApplications,
      pendingApplications,
      totalStudents,
      totalFaculty,
      todayApplications
    ] = await Promise.all([
      Leave.countDocuments(),
      Leave.countDocuments({ status: 'Pending' }),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'faculty', isActive: true }),
      Leave.countDocuments({
        createdAt: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0))
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalApplications,
        pendingApplications,
        totalStudents,
        totalFaculty,
        todayApplications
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
