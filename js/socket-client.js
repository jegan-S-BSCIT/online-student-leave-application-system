// Socket.IO client connection and real-time updates
let socket = null;

function initializeSocket() {
  if (!auth.isAuthenticated()) {
    return;
  }

  const user = auth.getUser();
  
  // Connect to Socket.IO server
  socket = io('http://localhost:5000', {
    transports: ['websocket', 'polling']
  });

  socket.on('connect', () => {
    console.log('✅ Connected to Socket.IO server');
    
    // Join user-specific room
    socket.emit('join', {
      userId: user._id || user.id,
      role: user.role
    });
  });

  socket.on('disconnect', () => {
    console.log('❌ Disconnected from Socket.IO server');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection error:', error);
  });

  // Student-specific events
  if (user.role === 'student') {
    socket.on('leave_applied', (data) => {
      console.log('Leave applied:', data);
      showToast('Your leave application was submitted!', 'success');
      // Refresh dashboard if on dashboard page
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });

    socket.on('leave_approved', (data) => {
      console.log('Leave approved:', data);
      showToast('Your leave application was approved!', 'success');
      // Refresh dashboard
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });

    socket.on('leave_rejected', (data) => {
      console.log('Leave rejected:', data);
      showToast('Your leave application was rejected.', 'warning');
      // Refresh dashboard
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });
  }

  // Faculty-specific events
  if (user.role === 'faculty') {
    socket.on('new_leave_application', (data) => {
      console.log('New leave application:', data);
      showToast('New leave application received!', 'info');
      // Refresh dashboard
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });
  }

  // Admin-specific events
  if (user.role === 'admin') {
    socket.on('new_leave_application', (data) => {
      console.log('New leave application:', data);
      showToast('New leave application submitted!', 'info');
      // Refresh dashboard
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });

    socket.on('leave_status_updated', (data) => {
      console.log('Leave status updated:', data);
      // Refresh dashboard
      if (typeof refreshDashboard === 'function') {
        refreshDashboard();
      }
    });
  }

  return socket;
}

// Initialize socket on page load if authenticated
document.addEventListener('DOMContentLoaded', () => {
  if (auth.isAuthenticated()) {
    initializeSocket();
  }
});

// Export
window.initializeSocket = initializeSocket;
window.socket = socket;
