// Faculty Dashboard Logic
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  if (!auth.isAuthenticated() || !auth.hasRole('faculty')) {
    window.location.href = '/login.html';
    return;
  }

  initializeDashboard();
  initializeSocket();
});

// Global refresh function for socket events
window.refreshDashboard = function() {
  populateStats();
  populatePendingApplications();
};

async function initializeDashboard() {
  const user = auth.getUser();
  
  // Display user info
  const facultyNameElement = document.getElementById('facultyName');
  const facultyIdElement = document.getElementById('facultyId');
  
  if (facultyNameElement) facultyNameElement.textContent = user.name;
  if (facultyIdElement) facultyIdElement.textContent = user.facultyId;

  // Load dashboard data
  await populateStats();
  await populatePendingApplications();

  // Set up logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      auth.logout();
    });
  }
}

async function populateStats() {
  try {
    const response = await fetchAPI('/faculty/dashboard-stats');

    if (response.success) {
      const { totalApplications, pendingCount, approvedCount, rejectedCount, totalStudents } = response.data;

      updateStatCard('totalApplications', totalApplications);
      updateStatCard('pendingApplications', pendingCount);
      updateStatCard('approvedApplications', approvedCount);
      updateStatCard('totalStudents', totalStudents);
    }
  } catch (error) {
    console.error('Error fetching stats:', error);
    showToast('Failed to load statistics', 'error');
  }
}

async function populatePendingApplications() {
  try {
    showTableLoadingState();
    const response = await fetchAPI('/faculty/pending-leaves');

    const tbody = document.querySelector('#pendingApplicationsTable tbody');
    
    if (!tbody) return;

    if (response.success && response.data.length > 0) {
      tbody.innerHTML = '';
      
      response.data.forEach(leave => {
        const row = document.createElement('tr');
        row.className = 'border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors';
        
        row.innerHTML = `
          <td class="px-6 py-4">
            <span class="font-medium text-gray-900 dark:text-white">${leave.applicationId}</span>
          </td>
          <td class="px-6 py-4">
            <div class="flex flex-col">
              <span class="font-medium text-gray-900 dark:text-white">${leave.studentName}</span>
              <span class="text-sm text-gray-500 dark:text-gray-400">${leave.studentId}</span>
            </div>
          </td>
          <td class="px-6 py-4">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLeaveTypeColor(leave.leaveType)}">
              ${leave.leaveType}
            </span>
          </td>
          <td class="px-6 py-4 text-gray-600 dark:text-gray-300">
            ${formatDate(leave.startDate)} - ${formatDate(leave.endDate)}
          </td>
          <td class="px-6 py-4 text-gray-500 dark:text-gray-400">
            ${formatDate(leave.createdAt)}
          </td>
          <td class="px-6 py-4">
            <div class="flex gap-2">
              <button onclick="viewApplication('${leave._id}')" class="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">
                View
              </button>
              <button onclick="approveLeave('${leave._id}')" class="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors">
                Approve
              </button>
              <button onclick="rejectLeave('${leave._id}')" class="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors">
                Reject
              </button>
            </div>
          </td>
        `;
        
        tbody.appendChild(row);
      });
    } else {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="px-6 py-12 text-center">
            <div class="text-gray-400 dark:text-gray-500">
              <svg class="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
              <p class="text-lg font-medium">No Pending Applications</p>
              <p class="text-sm">All applications have been reviewed</p>
            </div>
          </td>
        </tr>
      `;
    }
  } catch (error) {
    console.error('Error fetching pending applications:', error);
    showToast('Failed to load applications', 'error');
  }
}

// View application details
window.viewApplication = function(leaveId) {
  window.location.href = `faculty-application-detail.html?id=${leaveId}`;
};

// Approve leave
window.approveLeave = async function(leaveId) {
  if (!confirm('Are you sure you want to approve this leave application?')) {
    return;
  }

  const remarks = prompt('Add remarks (optional):');

  try {
    const response = await fetchAPI(`/faculty/approve/${leaveId}`, {
      method: 'POST',
      body: JSON.stringify({ remarks: remarks || 'Approved' })
    });

    if (response.success) {
      showToast('Leave application approved successfully!', 'success');
      await refreshDashboard();
    }
  } catch (error) {
    showToast(error.message || 'Failed to approve leave', 'error');
  }
};

// Reject leave
window.rejectLeave = async function(leaveId) {
  const remarks = prompt('Please provide a reason for rejection:');

  if (!remarks || remarks.trim().length < 5) {
    showToast('Please provide a valid reason (minimum 5 characters)', 'error');
    return;
  }

  try {
    const response = await fetchAPI(`/faculty/reject/${leaveId}`, {
      method: 'POST',
      body: JSON.stringify({ remarks })
    });

    if (response.success) {
      showToast('Leave application rejected', 'success');
      await refreshDashboard();
    }
  } catch (error) {
    showToast(error.message || 'Failed to reject leave', 'error');
  }
};

function updateStatCard(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

function getLeaveTypeColor(leaveType) {
  const colorMap = {
    'Medical Leave': 'bg-blue-100 text-blue-800',
    'Personal Leave': 'bg-purple-100 text-purple-800',
    'Emergency Leave': 'bg-red-100 text-red-800',
    'Family Function': 'bg-pink-100 text-pink-800',
    'Other': 'bg-gray-100 text-gray-800'
  };
  return colorMap[leaveType] || colorMap['Other'];
}

function showTableLoadingState() {
  const tbody = document.querySelector('#pendingApplicationsTable tbody');
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-6 py-12 text-center">
          <svg class="animate-spin h-8 w-8 mx-auto text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p class="mt-2 text-gray-600">Loading applications...</p>
        </td>
      </tr>
    `;
  }
}
