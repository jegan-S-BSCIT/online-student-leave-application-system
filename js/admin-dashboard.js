// Admin Dashboard Logic
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  if (!auth.isAuthenticated() || !auth.hasRole('admin')) {
    window.location.href = '/login.html';
    return;
  }

  initializeDashboard();
  initializeSocket();
});

// Global refresh function for socket events
window.refreshDashboard = function() {
  populateStats();
  populateAnalytics();
};

async function initializeDashboard() {
  const user = auth.getUser();
  
  // Display user info
  const adminNameElement = document.getElementById('adminName');
  if (adminNameElement) adminNameElement.textContent = user.name;

  // Load dashboard data
  await populateStats();
  await populateAnalytics();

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
    const response = await fetchAPI('/admin/dashboard-stats');

    if (response.success) {
      const { totalApplications, pendingApplications, totalStudents, totalFaculty, todayApplications } = response.data;

      updateStatCard('totalApplications', totalApplications);
      updateStatCard('pendingApplications', pendingApplications);
      updateStatCard('totalStudents', totalStudents);
      updateStatCard('totalFaculty', totalFaculty);
      
      // Update today's applications if element exists
      const todayElement = document.getElementById('todayApplications');
      if (todayElement) todayElement.textContent = todayApplications;
    }
  } catch (error) {
    console.error('Error fetching stats:', error);
    showToast('Failed to load statistics', 'error');
  }
}

async function populateAnalytics() {
  try {
    const response = await fetchAPI('/admin/analytics');

    if (response.success) {
      const { leaveTypeDistribution, monthlyTrends, departmentStats, recentActivity } = response.data;

      // Render leave type distribution chart
      renderLeaveTypeChart(leaveTypeDistribution);

      // Render monthly trends chart
      renderMonthlyTrendsChart(monthlyTrends);

      // Render department stats
      renderDepartmentStats(departmentStats);

      // Render recent activity
      renderRecentActivity(recentActivity);
    }
  } catch (error) {
    console.error('Error fetching analytics:', error);
    showToast('Failed to load analytics', 'error');
  }
}

function renderLeaveTypeChart(data) {
  const chartContainer = document.getElementById('leaveTypeChart');
  if (!chartContainer || !data) return;

  // Simple bar chart representation
  chartContainer.innerHTML = '';
  
  if (data.length === 0) {
    chartContainer.innerHTML = '<p class="text-gray-500 text-center">No data available</p>';
    return;
  }

  const maxCount = Math.max(...data.map(item => item.count));
  
  data.forEach(item => {
    const percentage = (item.count / maxCount) * 100;
    const bar = document.createElement('div');
    bar.className = 'mb-4';
    bar.innerHTML = `
      <div class="flex justify-between mb-1">
        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">${item.leaveType}</span>
        <span class="text-sm text-gray-600 dark:text-gray-400">${item.count}</span>
      </div>
      <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
        <div class="bg-blue-600 h-2.5 rounded-full" style="width: ${percentage}%"></div>
      </div>
    `;
    chartContainer.appendChild(bar);
  });
}

function renderMonthlyTrendsChart(data) {
  const chartContainer = document.getElementById('monthlyTrendsChart');
  if (!chartContainer || !data) return;

  chartContainer.innerHTML = '';
  
  if (data.length === 0) {
    chartContainer.innerHTML = '<p class="text-gray-500 text-center">No data available</p>';
    return;
  }

  const maxCount = Math.max(...data.map(item => item.count));
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  chartContainer.innerHTML = '<div class="flex items-end justify-between h-48 gap-2"></div>';
  const barsContainer = chartContainer.querySelector('div');

  data.forEach(item => {
    const height = (item.count / maxCount) * 100;
    const monthName = monthNames[item._id.month - 1];
    
    const bar = document.createElement('div');
    bar.className = 'flex-1 flex flex-col items-center';
    bar.innerHTML = `
      <div class="text-xs text-gray-600 dark:text-gray-400 mb-1">${item.count}</div>
      <div class="w-full bg-blue-600 rounded-t" style="height: ${height}%"></div>
      <div class="text-xs text-gray-700 dark:text-gray-300 mt-2">${monthName}</div>
    `;
    barsContainer.appendChild(bar);
  });
}

function renderDepartmentStats(data) {
  const container = document.getElementById('departmentStats');
  if (!container || !data) return;

  container.innerHTML = '';
  
  if (data.length === 0) {
    container.innerHTML = '<p class="text-gray-500 text-center">No data available</p>';
    return;
  }

  data.forEach(dept => {
    const card = document.createElement('div');
    card.className = 'bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700';
    card.innerHTML = `
      <h4 class="font-semibold text-gray-900 dark:text-white mb-3">${dept.department}</h4>
      <div class="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span class="text-gray-600 dark:text-gray-400">Total:</span>
          <span class="font-medium text-gray-900 dark:text-white ml-2">${dept.total}</span>
        </div>
        <div>
          <span class="text-gray-600 dark:text-gray-400">Approved:</span>
          <span class="font-medium text-green-600 ml-2">${dept.approved}</span>
        </div>
        <div>
          <span class="text-gray-600 dark:text-gray-400">Pending:</span>
          <span class="font-medium text-yellow-600 ml-2">${dept.pending}</span>
        </div>
        <div>
          <span class="text-gray-600 dark:text-gray-400">Rejected:</span>
          <span class="font-medium text-red-600 ml-2">${dept.rejected}</span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderRecentActivity(data) {
  const container = document.getElementById('recentActivity');
  if (!container || !data) return;

  container.innerHTML = '';
  
  if (data.length === 0) {
    container.innerHTML = '<p class="text-gray-500 text-center py-4">No recent activity</p>';
    return;
  }

  data.forEach(activity => {
    const item = document.createElement('div');
    item.className = 'border-b border-gray-200 dark:border-gray-700 py-3 last:border-b-0';
    item.innerHTML = `
      <div class="flex justify-between items-start">
        <div>
          <p class="text-sm font-medium text-gray-900 dark:text-white">
            ${activity.student?.name || 'Unknown'} - ${activity.applicationId}
          </p>
          <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
            ${activity.leaveType} | ${formatDate(activity.startDate)} - ${formatDate(activity.endDate)}
          </p>
        </div>
        <div class="text-right">
          ${getStatusBadge(activity.status)}
          <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">${formatDateTime(activity.updatedAt)}</p>
        </div>
      </div>
    `;
    container.appendChild(item);
  });
}

function updateStatCard(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}
