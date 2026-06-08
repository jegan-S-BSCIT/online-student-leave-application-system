// Register page logic
document.addEventListener('DOMContentLoaded', () => {
  // Check if already logged in
  if (auth.isAuthenticated()) {
    auth.redirectToDashboard();
    return;
  }

  const registerForm = document.getElementById('registerForm');
  const registerBtn = document.getElementById('registerBtn');
  const roleSelect = document.getElementById('role');
  const studentFields = document.getElementById('studentFields');
  const facultyFields = document.getElementById('facultyFields');
  const adminFields = document.getElementById('adminFields');

  // Show/hide fields based on role
  if (roleSelect) {
    roleSelect.addEventListener('change', (e) => {
      const role = e.target.value;
      
      // Hide all role-specific fields
      if (studentFields) studentFields.style.display = 'none';
      if (facultyFields) facultyFields.style.display = 'none';
      if (adminFields) adminFields.style.display = 'none';

      // Show relevant fields
      if (role === 'student' && studentFields) {
        studentFields.style.display = 'grid';
      } else if (role === 'faculty' && facultyFields) {
        facultyFields.style.display = 'block';
      } else if (role === 'admin' && adminFields) {
        adminFields.style.display = 'block';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Get common fields
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      const role = document.getElementById('role').value;
      const department = document.getElementById('department').value;
      const phoneNumber = document.getElementById('phoneNumber').value.trim();

      // Validation
      if (!name || !email || !password || !confirmPassword || !role || !department || !phoneNumber) {
        showToast('Please fill in all required fields', 'error');
        return;
      }

      if (password !== confirmPassword) {
        showToast('Passwords do not match', 'error');
        return;
      }

      if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
      }

      // Build request body
      const requestBody = {
        name,
        email,
        password,
        role,
        department,
        phoneNumber
      };

      // Add role-specific fields
      if (role === 'student') {
        const studentId = document.getElementById('studentId').value.trim();
        const year = document.getElementById('year').value;
        const section = document.getElementById('section').value.trim();
        const parentContact = document.getElementById('parentContact').value.trim();

        if (!studentId || !year || !section || !parentContact) {
          showToast('Please fill in all student fields', 'error');
          return;
        }

        requestBody.studentId = studentId;
        requestBody.year = parseInt(year);
        requestBody.section = section;
        requestBody.parentContact = parentContact;
      } else if (role === 'faculty') {
        const facultyId = document.getElementById('facultyId').value.trim();
        if (!facultyId) {
          showToast('Please provide Faculty ID', 'error');
          return;
        }
        requestBody.facultyId = facultyId;
      } else if (role === 'admin') {
        const adminId = document.getElementById('adminId').value.trim();
        if (!adminId) {
          showToast('Please provide Admin ID', 'error');
          return;
        }
        requestBody.adminId = adminId;
      }

      // Show loading
      const originalContent = showLoading(registerBtn);

      try {
        // Call register API
        const response = await fetchAPI('/auth/register', {
          method: 'POST',
          body: JSON.stringify(requestBody)
        });

        // Store authentication data
        auth.setToken(response.data.token);
        auth.setUser(response.data.user);

        showToast('Registration successful!', 'success');

        // Redirect to appropriate dashboard
        setTimeout(() => {
          auth.redirectToDashboard();
        }, 500);

      } catch (error) {
        hideLoading(registerBtn, originalContent);
        showToast(error.message || 'Registration failed', 'error');
      }
    });
  }
});
