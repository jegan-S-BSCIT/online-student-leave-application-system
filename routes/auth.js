const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      phoneNumber,
      studentId,
      facultyId,
      adminId,
      year,
      section,
      parentContact
    } = req.body;

    // Validation
    if (!name || !email || !password || !role || !department || !phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'Please provide all required fields'
      });
    }

    // Role-specific validations
    if (role === 'student' && (!studentId || !year || !section || !parentContact)) {
      return res.status(400).json({
        success: false,
        error: 'Students must provide studentId, year, section, and parentContact'
      });
    }

    if (role === 'faculty' && !facultyId) {
      return res.status(400).json({
        success: false,
        error: 'Faculty must provide facultyId'
      });
    }

    if (role === 'admin' && !adminId) {
      return res.status(400).json({
        success: false,
        error: 'Admin must provide adminId'
      });
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email already registered'
      });
    }

    // Check if ID already exists
    if (role === 'student' && studentId) {
      const existingStudent = await User.findByStudentId(studentId);
      if (existingStudent) {
        return res.status(400).json({
          success: false,
          error: 'Student ID already exists'
        });
      }
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role,
      department,
      phone: phoneNumber,
      studentId: role === 'student' ? studentId : undefined,
      semester: role === 'student' ? year : undefined,
      parentPhone: role === 'student' ? parentContact : undefined
    });

    // Generate token
    const token = generateToken(user.id, user.role);

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: userWithoutPassword,
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed. Please try again.'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email and password'
      });
    }

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Account is deactivated. Please contact admin.'
      });
    }

    // Verify password
    const isPasswordValid = await User.comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user.id, user.role);

    // Remove password from response
    const { password: _, ...userResponse } = user;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.'
    });
  }
});

// @route   POST /api/auth/validate
// @desc    Validate token and get user data
// @access  Private
router.post('/validate', async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Token is required'
      });
    }

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    const user = await User.findById(decoded.userId);
    
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }

    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: { user: userWithoutPassword }
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
});

module.exports = router;
