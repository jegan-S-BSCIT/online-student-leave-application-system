// Login page logic
document.addEventListener('DOMContentLoaded', async () => {
  // Check if already logged in (and validate token)
  if (auth.isAuthenticated()) {
    const isValid = await auth.validateSession();
    if (isValid) {
      auth.redirectToDashboard();
      return;
    }
  }

  const loginForm = document.getElementById('loginForm');
  const loginBtn = document.getElementById('loginBtn');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validation
    if (!email || !password) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    // Show loading
    const originalContent = showLoading(loginBtn);

    try {
      // Call login API
      const response = await fetchAPI('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      // Store authentication data
      auth.setToken(response.data.token);
      auth.setUser(response.data.user);

      showToast('Login successful!', 'success');

      // Redirect to appropriate dashboard
      setTimeout(() => {
        auth.redirectToDashboard();
      }, 500);

    } catch (error) {
      hideLoading(loginBtn, originalContent);
      showToast(error.message || 'Login failed', 'error');
    }
  });
});
