// API Base URL
const API_BASE_URL = 'http://localhost:5000/api';

// Authentication utilities
const auth = {
  // Get token from localStorage
  getToken() {
    return localStorage.getItem('token');
  },

  // Set token in localStorage
  setToken(token) {
    localStorage.setItem('token', token);
  },

  // Get user from localStorage
  getUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },

  // Set user in localStorage
  setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Clear authentication data
  logout(redirect = true) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (redirect) {
      window.location.href = '/login.html';
    }
  },

  // Check if user is authenticated
  isAuthenticated() {
    const token = this.getToken();
    const user = this.getUser();
    if (!token || !user) {
      if (token && !user) {
        localStorage.removeItem('token');
      }
      return false;
    }
    return true;
  },

  // Check user role
  hasRole(role) {
    const user = this.getUser();
    return user && user.role === role;
  },

  // Redirect based on role
  redirectToDashboard() {
    const user = this.getUser();
    if (!user) return;

    switch (user.role) {
      case 'student':
        window.location.href = '/student-dashboard.html';
        break;
      case 'faculty':
        window.location.href = '/faculty-dashboard.html';
        break;
      case 'admin':
        window.location.href = '/admin-dashboard.html';
        break;
      default:
        window.location.href = '/index.html';
    }
  },

  // Validate token with backend to prevent redirect loops
  async validateSession() {
    const token = this.getToken();
    if (!token) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token })
      });

      if (!response.ok) {
        this.logout(false);
        return false;
      }

      const data = await response.json();
      if (data?.data?.user) {
        this.setUser(data.data.user);
      }
      return true;
    } catch (error) {
      console.error('Session validation failed:', error);
      this.logout(false);
      return false;
    }
  }
};

// API fetch wrapper
async function fetchAPI(endpoint, options = {}) {
  const token = auth.getToken();
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers
    }
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      // Handle authentication errors
      if (response.status === 401) {
        auth.logout();
      }
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Show toast notification
function showToast(message, type = 'info') {
  // Create toast element
  const toast = document.createElement('div');
  toast.className = `fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg text-white transition-opacity duration-300 ${
    type === 'success' ? 'bg-green-500' :
    type === 'error' ? 'bg-red-500' :
    type === 'warning' ? 'bg-yellow-500' :
    'bg-blue-500'
  }`;
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Show loading spinner
function showLoading(element) {
  const originalContent = element.innerHTML;
  element.disabled = true;
  element.innerHTML = `
    <svg class="animate-spin h-5 w-5 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  `;
  return originalContent;
}

function hideLoading(element, originalContent) {
  element.disabled = false;
  element.innerHTML = originalContent;
}

// Format date
function formatDate(dateString) {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('en-US', options);
}

// Format date with time
function formatDateTime(dateString) {
  const options = { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return new Date(dateString).toLocaleDateString('en-US', options);
}

// Get status badge HTML
function getStatusBadge(status) {
  const badges = {
    'Pending': '<span class="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">Pending</span>',
    'Approved': '<span class="px-3 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">Approved</span>',
    'Rejected': '<span class="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">Rejected</span>'
  };
  return badges[status] || status;
}

// Export utilities
window.auth = auth;
window.fetchAPI = fetchAPI;
window.showToast = showToast;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.formatDate = formatDate;
window.formatDateTime = formatDateTime;
window.getStatusBadge = getStatusBadge;
window.API_BASE_URL = API_BASE_URL;
