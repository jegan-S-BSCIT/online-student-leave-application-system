/**
 * Student Dashboard - Fully Functional Real-Time Application
 * Features: Authentication, Leave Management, Profile, Notifications, Receipt Download
 */

// ============================================
// GLOBAL STATE
// ============================================
let currentUser = null;
let currentView = 'dashboard';
let allLeaves = [];
let allNotifications = [];

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 Student Dashboard Loading...');
  
  // Check authentication
  if (!auth.isAuthenticated() || !auth.hasRole('student')) {
    console.warn('❌ Not authenticated. Redirecting to login...');
    window.location.href = '/login.html';
    return;
  }

  // Initialize dashboard
  try {
    await initializeDashboard();
    setupEventListeners();
    initializeSocket();
    
    console.log('✅ Dashboard initialized successfully');
  } catch (error) {
    console.error('❌ Dashboard initialization failed:', error);
    showToast('Failed to initialize dashboard', 'error');
  }
});

/**
 * Initialize dashboard with user data and statistics
 */
async function initializeDashboard() {
  currentUser = auth.getUser();
  console.log('📝 Current User:', currentUser);

  // Set user info in sidebar
  document.getElementById('studentName').textContent = currentUser.name || 'Student';
  document.getElementById('studentId').textContent = currentUser.studentId || '--';
  document.getElementById('profileName').value = currentUser.name || '';
  document.getElementById('profileStudentId').value = currentUser.studentId || '';
  document.getElementById('profileEmail').value = currentUser.email || '';
  document.getElementById('profileDepartment').value = currentUser.department || '';
  document.getElementById('profilePhone').value = currentUser.phone || '';
  document.getElementById('profileParentPhone').value = currentUser.parentPhone || '';

  // Set avatar initial
  const initial = (currentUser.name || 'S').charAt(0).toUpperCase();
  document.getElementById('avatarInitial').textContent = initial;

  // Set academic year
  const year = new Date().getFullYear();
  document.getElementById('academicYear').textContent = `AY ${year}-${year + 1}`;

  // Load dashboard data
  await loadDashboardStats();
  await loadRecentApplications();
  await loadNotifications();

  // Set minimum date for leave application to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('fromDate').setAttribute('min', today);
  document.getElementById('toDate').setAttribute('min', today);
}

/**
 * Setup event listeners for all interactive elements
 */
function setupEventListeners() {
  // Navigation
  document.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const hash = e.currentTarget.getAttribute('href').substring(1);
      switchView(hash);
    });
  });

  // Apply Leave button
  document.getElementById('applyLeaveBtn').addEventListener('click', () => switchView('apply-leave'));

  // Apply Leave form
  document.getElementById('applyLeaveForm').addEventListener('submit', handleApplyLeave);

  // Calculate days on date change
  ['fromDate', 'toDate'].forEach(id => {
    document.getElementById(id).addEventListener('change', calculateDays);
  });

  // Contact form
  document.getElementById('contactForm').addEventListener('submit', handleUpdateContact);

  // Password form
  document.getElementById('passwordForm').addEventListener('submit', handleChangePassword);

  // Logout button
  document.getElementById('logoutBtn').addEventListener('click', () => {
    if (confirm('Are you sure you want to logout?')) {
      auth.logout();
    }
  });

  // Notifications
  document.getElementById('markAllReadBtn').addEventListener('click', markAllNotificationsAsRead);

  // Receipt modal
  document.getElementById('downloadPdfBtn').addEventListener('click', downloadReceiptPDF);
  document.getElementById('downloadCsvBtn').addEventListener('click', downloadReceiptCSV);
  document.getElementById('downloadJsonBtn').addEventListener('click', downloadReceiptJSON);
}

// ============================================
// VIEW MANAGEMENT
// ============================================

/**
 * Switch between different dashboard views
 */
function switchView(view) {
  // Hide all views
  document.getElementById('dashboardView').classList.add('hidden');
  document.getElementById('applyLeaveView').classList.add('hidden');
  document.getElementById('historyView').classList.add('hidden');
  document.getElementById('notificationsView').classList.add('hidden');
  document.getElementById('profileView').classList.add('hidden');

  // Update navigation
  document.querySelectorAll('nav a').forEach(link => {
    link.classList.remove('bg-primary', 'text-white');
    link.classList.add('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
  });

  // Show selected view
  currentView = view;
  switch (view) {
    case 'dashboard':
      document.getElementById('dashboardView').classList.remove('hidden');
      document.getElementById('pageTitle').textContent = 'Dashboard Overview';
      document.querySelector('nav a[href="#dashboard"]').classList.add('bg-primary', 'text-white');
      document.querySelector('nav a[href="#dashboard"]').classList.remove('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
      loadDashboardStats();
      loadRecentApplications();
      break;
    case 'apply-leave':
      document.getElementById('applyLeaveView').classList.remove('hidden');
      document.getElementById('pageTitle').textContent = 'Apply for Leave';
      document.querySelector('nav a[href="#apply-leave"]').classList.add('bg-primary', 'text-white');
      document.querySelector('nav a[href="#apply-leave"]').classList.remove('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
      break;
    case 'history':
      document.getElementById('historyView').classList.remove('hidden');
      document.getElementById('pageTitle').textContent = 'Leave History';
      document.querySelector('nav a[href="#history"]').classList.add('bg-primary', 'text-white');
      document.querySelector('nav a[href="#history"]').classList.remove('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
      loadLeaveHistory();
      break;
    case 'notifications':
      document.getElementById('notificationsView').classList.remove('hidden');
      document.getElementById('pageTitle').textContent = 'Notifications';
      document.querySelector('nav a[href="#notifications"]').classList.add('bg-primary', 'text-white');
      document.querySelector('nav a[href="#notifications"]').classList.remove('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
      renderNotifications();
      break;
    case 'profile':
      document.getElementById('profileView').classList.remove('hidden');
      document.getElementById('pageTitle').textContent = 'My Profile';
      document.querySelector('nav a[href="#profile"]').classList.add('bg-primary', 'text-white');
      document.querySelector('nav a[href="#profile"]').classList.remove('text-slate-600', 'dark:text-slate-400', 'hover:bg-slate-100', 'dark:hover:bg-slate-800');
      break;
  }

  // Scroll to top
  document.querySelector('main').scrollTop = 0;
}

// ============================================
// DASHBOARD STATS
// ============================================

/**
 * Load and display dashboard statistics
 */
async function loadDashboardStats() {
  try {
    const response = await fetchAPI('/student/leaves/stats');
    
    if (response.success) {
      const { totalLeaves, approvedCount, pendingCount, rejectedCount } = response.data;

      // Update counts
      updateElement('totalLeavesCount', totalLeaves);
      updateElement('approvedCount', approvedCount);
      updateElement('pendingCount', pendingCount);
      updateElement('rejectedCount', rejectedCount);

      // Update progress bars
      updateProgressBar('totalLeavesProgress', 100);
      updateProgressBar('approvedProgress', totalLeaves > 0 ? (approvedCount / totalLeaves * 100) : 0);
      updateProgressBar('pendingProgress', totalLeaves > 0 ? (pendingCount / totalLeaves * 100) : 0);
      updateProgressBar('rejectedProgress', totalLeaves > 0 ? (rejectedCount / totalLeaves * 100) : 0);

      console.log('✅ Dashboard stats loaded');
    } else {
      console.error('Failed to load stats:', response.error);
      showToast('Failed to load dashboard statistics', 'error');
    }
  } catch (error) {
    console.error('Error loading dashboard stats:', error);
    showToast('Error loading statistics', 'error');
  }
}

// ============================================
// RECENT APPLICATIONS
// ============================================

/**
 * Load and display recent leave applications
 */
async function loadRecentApplications() {
  try {
    const response = await fetchAPI('/student/leaves/recent');
    
    if (response.success && response.data.length > 0) {
      const tbody = document.querySelector('#recentApplicationsTable tbody');
      tbody.innerHTML = '';

      response.data.forEach(leave => {
        const row = createLeaveRow(leave);
        tbody.appendChild(row);
      });

      console.log('✅ Recent applications loaded:', response.data.length);
    } else {
      const tbody = document.querySelector('#recentApplicationsTable tbody');
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="px-6 py-12 text-center">
            <div class="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
              <span class="material-symbols-outlined text-[48px]">folder_open</span>
              <p class="font-medium">No applications yet</p>
              <p class="text-xs">Start by applying for your first leave</p>
            </div>
          </td>
        </tr>
      `;
    }
  } catch (error) {
    console.error('Error loading recent applications:', error);
    showToast('Failed to load recent applications', 'error');
  }
}

/**
 * Load complete leave history
 */
async function loadLeaveHistory() {
  try {
    const response = await fetchAPI('/student/leaves');
    
    if (response.success && response.data.length > 0) {
      allLeaves = response.data;
      const tbody = document.querySelector('#historyTable tbody');
      tbody.innerHTML = '';

      response.data.forEach(leave => {
        const row = createLeaveRow(leave, true);
        tbody.appendChild(row);
      });

      console.log('✅ Leave history loaded:', response.data.length);
    } else {
      const tbody = document.querySelector('#historyTable tbody');
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="px-6 py-12 text-center">
            <div class="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
              <span class="material-symbols-outlined text-[48px]">history</span>
              <p class="font-medium">No leave history</p>
              <p class="text-xs">Your leave applications will appear here</p>
            </div>
          </td>
        </tr>
      `;
    }
  } catch (error) {
    console.error('Error loading leave history:', error);
    showToast('Failed to load leave history', 'error');
  }
}

/**
 * Create a table row for a leave application
 */
function createLeaveRow(leave, includeDownload = false) {
  const row = document.createElement('tr');
  row.className = 'border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors';

  const days = calculateDateDifference(leave.startDate, leave.endDate) + 1;
  const statusBadge = getStatusBadge(leave.status);

  let actionsHtml = '';
  if (includeDownload) {
    actionsHtml = `
      <div class="flex items-center gap-2">
        <button onclick="viewLeaveDetails('${leave.id}')" class="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20">
          View
        </button>
        <button onclick="downloadReceipt('${leave.id}')" class="text-green-600 hover:text-green-800 dark:text-green-400 text-sm font-medium px-2 py-1 rounded hover:bg-green-50 dark:hover:bg-green-900/20">
          <span class="material-symbols-outlined inline text-[18px]">download</span>
        </button>
      </div>
    `;
  } else {
    actionsHtml = `
      <button onclick="downloadReceipt('${leave.id}')" class="text-green-600 hover:text-green-800 dark:text-green-400 text-sm font-medium px-2 py-1 rounded hover:bg-green-50 dark:hover:bg-green-900/20">
        <span class="material-symbols-outlined inline text-[18px]">download</span>
      </button>
    `;
  }

  row.innerHTML = `
    <td class="px-6 py-4 font-medium text-slate-900 dark:text-white text-xs">${leave.id.substring(0, 8).toUpperCase()}...</td>
    <td class="px-6 py-4"><span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLeaveTypeColor(leave.leaveType)}">${leave.leaveType}</span></td>
    <td class="px-6 py-4 text-slate-600 dark:text-slate-300">${formatDate(leave.startDate)} - ${formatDate(leave.endDate)}</td>
    <td class="px-6 py-4 text-slate-600 dark:text-slate-300 font-medium">${days}</td>
    <td class="px-6 py-4">${statusBadge}</td>
    <td class="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm">${formatDate(leave.submittedAt)}</td>
    <td class="px-6 py-4 text-right">${actionsHtml}</td>
  `;

  return row;
}

// ============================================
// APPLY LEAVE
// ============================================

/**
 * Calculate number of days between two dates
 */
function calculateDays() {
  const fromDate = new Date(document.getElementById('fromDate').value);
  const toDate = new Date(document.getElementById('toDate').value);

  if (fromDate && toDate && fromDate <= toDate) {
    const days = calculateDateDifference(fromDate, toDate) + 1;
    document.getElementById('numberOfDays').value = days;
  } else {
    document.getElementById('numberOfDays').value = '';
  }
}

/**
 * Calculate difference in days between two dates
 */
function calculateDateDifference(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const time = Math.abs(d2 - d1);
  return Math.ceil(time / (1000 * 60 * 60 * 24));
}

/**
 * Handle leave application submission
 */
async function handleApplyLeave(e) {
  e.preventDefault();

  const leaveType = document.getElementById('leaveType').value.trim();
  const fromDate = document.getElementById('fromDate').value;
  const toDate = document.getElementById('toDate').value;
  const reason = document.getElementById('reason').value.trim();
  const documentFile = document.getElementById('leaveDocument').files[0];

  // Validation
  if (!leaveType || !fromDate || !toDate || !reason) {
    showToast('Please fill all required fields', 'error');
    return;
  }

  if (new Date(fromDate) > new Date(toDate)) {
    showToast('End date must be after or equal to start date', 'error');
    return;
  }

  try {
    // Show loading state
    const submitBtn = document.getElementById('submitLeaveBtn');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="material-symbols-outlined inline mr-2 animate-spin">hourglass_bottom</span>Submitting...';

    // Prepare form data
    const formData = new FormData();
    formData.append('leaveType', leaveType);
    formData.append('startDate', fromDate);
    formData.append('endDate', toDate);
    formData.append('reason', reason);
    if (documentFile) {
      formData.append('document', documentFile);
    }

    // Send request
    const token = auth.getToken();
    const response = await fetch(`${API_BASE_URL}/student/apply-leave`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const data = await response.json();

    if (response.ok && data.success) {
      showToast('Leave application submitted successfully! ✅', 'success');
      
      // Reset form
      document.getElementById('applyLeaveForm').reset();
      document.getElementById('numberOfDays').value = '';

      // Refresh dashboard
      await loadDashboardStats();
      await loadRecentApplications();

      // Switch back to dashboard
      setTimeout(() => switchView('dashboard'), 1500);
    } else {
      showToast(data.error || 'Failed to submit application', 'error');
    }

    // Restore button
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  } catch (error) {
    console.error('Error submitting leave application:', error);
    showToast('Error submitting application', 'error');
    const submitBtn = document.getElementById('submitLeaveBtn');
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<span class="material-symbols-outlined inline mr-2 text-sm">check_circle</span>Submit Application';
  }
}

// ============================================
// NOTIFICATIONS
// ============================================

/**
 * Load notifications from server
 */
async function loadNotifications() {
  try {
    const response = await fetchAPI('/student/notifications');
    
    if (response.success) {
      allNotifications = response.data || [];
      const unreadCount = allNotifications.filter(n => !n.isRead).length;

      // Update badge
      const badge = document.getElementById('notificationBadge');
      if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = 'block';
      } else {
        badge.style.display = 'none';
      }

      console.log('✅ Notifications loaded:', allNotifications.length);
    }
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

/**
 * Render notifications in the notifications view
 */
function renderNotifications() {
  const container = document.getElementById('notificationsList');

  if (allNotifications.length === 0) {
    container.innerHTML = `
      <div class="px-6 py-12 text-center">
        <div class="flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
          <span class="material-symbols-outlined text-[48px]">notifications_none</span>
          <p class="font-medium">No notifications</p>
          <p class="text-xs">You're all caught up!</p>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = allNotifications.map(notification => `
    <div class="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start gap-4 ${!notification.isRead ? 'bg-blue-50 dark:bg-blue-900/10' : ''}">
      <div class="flex-1">
        <div class="flex items-center gap-2 mb-1">
          <p class="font-semibold text-slate-900 dark:text-white">${notification.title || 'Notification'}</p>
          ${!notification.isRead ? '<span class="text-xs bg-blue-500 text-white px-2 py-0.5 rounded-full">New</span>' : ''}
        </div>
        <p class="text-sm text-slate-600 dark:text-slate-400 mb-2">${notification.message}</p>
        <p class="text-xs text-slate-500 dark:text-slate-500">${formatDate(notification.createdAt)}</p>
      </div>
      <button onclick="markNotificationAsRead('${notification.id}')" class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>
  `).join('');
}

/**
 * Mark a notification as read
 */
async function markNotificationAsRead(notificationId) {
  try {
    const response = await fetchAPI(`/student/notifications/${notificationId}/read`, { method: 'PUT' });
    
    if (response.success) {
      await loadNotifications();
      renderNotifications();
    }
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

/**
 * Mark all notifications as read
 */
async function markAllNotificationsAsRead() {
  try {
    const response = await fetchAPI('/student/notifications/read-all', { method: 'PUT' });
    
    if (response.success) {
      await loadNotifications();
      renderNotifications();
      showToast('All notifications marked as read', 'success');
    }
  } catch (error) {
    console.error('Error marking all as read:', error);
  }
}

// ============================================
// PROFILE
// ============================================

/**
 * Handle contact information update
 */
async function handleUpdateContact(e) {
  e.preventDefault();

  const phone = document.getElementById('profilePhone').value.trim();
  const parentPhone = document.getElementById('profileParentPhone').value.trim();

  if (!phone || !parentPhone) {
    showToast('Please fill all contact fields', 'error');
    return;
  }

  try {
    const response = await fetchAPI('/student/profile', {
      method: 'PUT',
      body: JSON.stringify({ phone, parentPhone })
    });

    if (response.success) {
      showToast('Contact information updated successfully', 'success');
      
      // Update local user data
      currentUser.phone = phone;
      currentUser.parentPhone = parentPhone;
      auth.setUser(currentUser);
    } else {
      showToast(response.error || 'Failed to update contact information', 'error');
    }
  } catch (error) {
    console.error('Error updating contact:', error);
    showToast('Error updating contact information', 'error');
  }
}

/**
 * Handle password change
 */
async function handleChangePassword(e) {
  e.preventDefault();

  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  // Validation
  if (!currentPassword || !newPassword || !confirmPassword) {
    showToast('Please fill all password fields', 'error');
    return;
  }

  if (newPassword.length < 6) {
    showToast('New password must be at least 6 characters', 'error');
    return;
  }

  if (newPassword !== confirmPassword) {
    showToast('New passwords do not match', 'error');
    return;
  }

  if (newPassword === currentPassword) {
    showToast('New password must be different from current password', 'error');
    return;
  }

  try {
    const response = await fetchAPI('/student/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });

    if (response.success) {
      showToast('Password changed successfully', 'success');
      document.getElementById('passwordForm').reset();
    } else {
      showToast(response.error || 'Failed to change password', 'error');
    }
  } catch (error) {
    console.error('Error changing password:', error);
    showToast('Error changing password', 'error');
  }
}

// ============================================
// RECEIPT DOWNLOAD
// ============================================

/**
 * Show receipt download modal
 */
async function downloadReceipt(leaveId) {
  try {
    // Find the leave in the current list or fetch it
    let leave = allLeaves.find(l => l.id === leaveId);
    
    if (!leave) {
      // If not found in history, try recent applications
      const response = await fetchAPI(`/student/leaves/${leaveId}`);
      if (response.success) {
        leave = response.data;
      }
    }

    if (!leave) {
      showToast('Leave not found', 'error');
      return;
    }

    // Store current leave for download functions
    window.currentLeaveForReceipt = leave;

    // Display receipt content
    const receiptContent = document.getElementById('receiptContent');
    receiptContent.innerHTML = `
      <div class="space-y-4">
        <div class="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h4 class="font-semibold text-slate-900 dark:text-white mb-2">Leave Application Receipt</h4>
          <p class="text-xs text-slate-500 dark:text-slate-400">Receipt ID: ${leave.id}</p>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-xs font-medium text-slate-600 dark:text-slate-400">Leave Type</p>
            <p class="text-sm font-semibold text-slate-900 dark:text-white">${leave.leaveType}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-slate-600 dark:text-slate-400">Status</p>
            <p class="text-sm font-semibold">${getStatusBadgeText(leave.status)}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-slate-600 dark:text-slate-400">From Date</p>
            <p class="text-sm font-semibold text-slate-900 dark:text-white">${formatDate(leave.startDate)}</p>
          </div>
          <div>
            <p class="text-xs font-medium text-slate-600 dark:text-slate-400">To Date</p>
            <p class="text-sm font-semibold text-slate-900 dark:text-white">${formatDate(leave.endDate)}</p>
          </div>
        </div>

        <div>
          <p class="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Reason</p>
          <p class="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2 rounded">${leave.reason}</p>
        </div>

        <div>
          <p class="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Applied On</p>
          <p class="text-sm text-slate-900 dark:text-white">${new Date(leave.submittedAt).toLocaleString()}</p>
        </div>
      </div>
    `;

    // Show modal
    openModal('receiptModal');
  } catch (error) {
    console.error('Error loading receipt:', error);
    showToast('Error loading receipt', 'error');
  }
}

/**
 * Download receipt as PDF
 */
function downloadReceiptPDF() {
  const leave = window.currentLeaveForReceipt;
  if (!leave) return;

  const element = document.getElementById('receiptContent');
  const opt = {
    margin: 10,
    filename: `leave_receipt_${leave.id.substring(0, 8)}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
  };
  html2pdf().set(opt).from(element).save();
  showToast('Receipt downloaded as PDF', 'success');
}

/**
 * Download receipt as CSV
 */
function downloadReceiptCSV() {
  const leave = window.currentLeaveForReceipt;
  if (!leave) return;

  const csv = [
    ['Leave Receipt', ''],
    ['Receipt ID', leave.id],
    ['Leave Type', leave.leaveType],
    ['From Date', formatDate(leave.startDate)],
    ['To Date', formatDate(leave.endDate)],
    ['Days', calculateDateDifference(leave.startDate, leave.endDate) + 1],
    ['Status', getStatusBadgeText(leave.status)],
    ['Reason', leave.reason],
    ['Applied On', new Date(leave.submittedAt).toLocaleString()],
    ['Student Name', currentUser.name],
    ['Student ID', currentUser.studentId],
    ['Department', currentUser.department]
  ];

  const csvContent = csv.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leave_receipt_${leave.id.substring(0, 8)}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
  
  showToast('Receipt downloaded as CSV', 'success');
}

/**
 * Download receipt as JSON
 */
function downloadReceiptJSON() {
  const leave = window.currentLeaveForReceipt;
  if (!leave) return;

  const receipt = {
    receiptId: leave.id,
    leaveType: leave.leaveType,
    fromDate: formatDate(leave.startDate),
    toDate: formatDate(leave.endDate),
    totalDays: calculateDateDifference(leave.startDate, leave.endDate) + 1,
    status: getStatusBadgeText(leave.status),
    reason: leave.reason,
    appliedOn: new Date(leave.submittedAt).toLocaleString(),
    student: {
      name: currentUser.name,
      id: currentUser.studentId,
      email: currentUser.email,
      department: currentUser.department
    }
  };

  const jsonStr = JSON.stringify(receipt, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leave_receipt_${leave.id.substring(0, 8)}.json`;
  a.click();
  window.URL.revokeObjectURL(url);
  
  showToast('Receipt downloaded as JSON', 'success');
}

/**
 * View leave details
 */
async function viewLeaveDetails(leaveId) {
  const leave = allLeaves.find(l => l.id === leaveId);
  if (leave) {
    alert(`Leave Details:\n\nType: ${leave.leaveType}\nFrom: ${formatDate(leave.startDate)}\nTo: ${formatDate(leave.endDate)}\nReason: ${leave.reason}\nStatus: ${getStatusBadgeText(leave.status)}`);
  }
}

// ============================================
// UTILITIES
// ============================================

/**
 * Update element text content
 */
function updateElement(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

/**
 * Update progress bar width
 */
function updateProgressBar(id, width) {
  const element = document.getElementById(id);
  if (element) {
    element.style.width = width + '%';
  }
}

/**
 * Get leave type color classes
 */
function getLeaveTypeColor(leaveType) {
  const colors = {
    'Medical': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    'Personal': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    'Emergency': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    'Other': 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
  };
  return colors[leaveType] || colors['Other'];
}

/**
 * Get status badge HTML
 */
function getStatusBadge(status) {
  const badges = {
    'pending': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">⏳ Pending</span>',
    'approved': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">✅ Approved</span>',
    'rejected': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400">❌ Rejected</span>'
  };
  return badges[status] || badges['pending'];
}

/**
 * Get status badge text
 */
function getStatusBadgeText(status) {
  const text = {
    'pending': 'Pending',
    'approved': 'Approved',
    'rejected': 'Rejected'
  };
  return text[status] || 'Unknown';
}

/**
 * Format date to readable string
 */
function formatDate(date) {
  if (!date) return '--';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/**
 * Open modal
 */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
  }
}

/**
 * Close modal
 */
function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
  }
}

// ============================================
// SOCKET.IO INTEGRATION
// ============================================

/**
 * Initialize Socket.IO for real-time updates
 */
function initializeSocket() {
  try {
    if (window.io) {
      const socket = window.io('http://localhost:5000', {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
      });

      // Join student room
      socket.emit('join-room', { room: `student-${currentUser.id}`, role: 'student' });

      // Listen for real-time updates
      socket.on('leave_updated', (data) => {
        console.log('📨 Leave updated:', data);
        loadDashboardStats();
        loadRecentApplications();
        if (currentView === 'history') {
          loadLeaveHistory();
        }
      });

      socket.on('notification', (data) => {
        console.log('🔔 New notification:', data);
        loadNotifications();
        showToast(data.message || 'You have a new notification', 'info');
      });

      socket.on('leave_approved', (data) => {
        console.log('✅ Leave approved:', data);
        loadDashboardStats();
        loadNotifications();
        showToast('Your leave has been approved! 🎉', 'success');
      });

      socket.on('leave_rejected', (data) => {
        console.log('❌ Leave rejected:', data);
        loadDashboardStats();
        loadNotifications();
        showToast('Your leave request was rejected', 'error');
      });

      console.log('✅ Socket.IO initialized');
    }
  } catch (error) {
    console.error('Socket.IO initialization error:', error);
  }
}

// ============================================
// PAGE UNLOAD HANDLER
// ============================================

/**
 * Cleanup on page unload
 */
window.addEventListener('beforeunload', () => {
  // Any cleanup if needed
});

console.log('🎓 Student Dashboard module loaded');

