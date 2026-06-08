// Student Apply Leave Logic
document.addEventListener('DOMContentLoaded', () => {
  // Check authentication
  if (!auth.isAuthenticated() || !auth.hasRole('student')) {
    window.location.href = '/login.html';
    return;
  }

  const user = auth.getUser();
  
  // Display user info
  const studentNameElement = document.getElementById('studentName');
  const studentIdElement = document.getElementById('studentId');
  
  if (studentNameElement) studentNameElement.textContent = user.name;
  if (studentIdElement) studentIdElement.textContent = user.studentId;

  // Set up form
  const applyLeaveForm = document.getElementById('applyLeaveForm');
  const submitBtn = document.getElementById('submitBtn');
  const startDateInput = document.getElementById('startDate');
  const endDateInput = document.getElementById('endDate');

  // Set minimum date to today
  const today = new Date().toISOString().split('T')[0];
  if (startDateInput) startDateInput.min = today;
  if (endDateInput) endDateInput.min = today;

  // Update end date minimum when start date changes
  if (startDateInput && endDateInput) {
    startDateInput.addEventListener('change', () => {
      endDateInput.min = startDateInput.value;
      if (endDateInput.value && endDateInput.value < startDateInput.value) {
        endDateInput.value = startDateInput.value;
      }
    });
  }

  // Form submission
  if (applyLeaveForm) {
    applyLeaveForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Get form data
      const leaveType = document.getElementById('leaveType').value;
      const startDate = document.getElementById('startDate').value;
      const endDate = document.getElementById('endDate').value;
      const reason = document.getElementById('reason').value.trim();
      const documentInput = document.getElementById('document');

      // Validation
      if (!leaveType || !startDate || !endDate || !reason) {
        showToast('Please fill in all required fields', 'error');
        return;
      }

      if (reason.length < 10) {
        showToast('Reason must be at least 10 characters', 'error');
        return;
      }

      if (new Date(startDate) > new Date(endDate)) {
        showToast('End date must be after start date', 'error');
        return;
      }

      // Show loading
      const originalContent = showLoading(submitBtn);

      try {
        // Create FormData for file upload
        const formData = new FormData();
        formData.append('leaveType', leaveType);
        formData.append('startDate', startDate);
        formData.append('endDate', endDate);
        formData.append('reason', reason);

        // Add document if provided
        if (documentInput.files.length > 0) {
          formData.append('document', documentInput.files[0]);
        }

        // Submit leave application
        const token = auth.getToken();
        const response = await fetch(`${API_BASE_URL}/student/apply-leave`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to submit leave application');
        }

        // Success
        showToast('Leave application submitted successfully!', 'success');

        // Reset form
        applyLeaveForm.reset();

        // Redirect to dashboard after 1.5 seconds
        setTimeout(() => {
          window.location.href = '/student-dashboard.html';
        }, 1500);

      } catch (error) {
        hideLoading(submitBtn, originalContent);
        showToast(error.message || 'Failed to submit leave application', 'error');
      }
    });
  }

  // Cancel button
  const cancelBtn = document.getElementById('cancelBtn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      window.location.href = '/student-dashboard.html';
    });
  }

  // Set up logout button
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      auth.logout();
    });
  }
});
