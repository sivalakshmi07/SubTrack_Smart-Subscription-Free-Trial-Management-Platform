// Login page: client-side checks only (backend connection comes later)

const form = document.getElementById('loginForm');
const emailInput = document.getElementById('email');   // this box takes a username OR an email
const passwordInput = document.getElementById('password');
const formMessage = document.getElementById('formMessage');
// Coming from the register page: show a welcome message
if (new URLSearchParams(window.location.search).get('registered') === '1') {
  formMessage.className = 'alert alert-success';
  formMessage.textContent = 'Account created! Please log in.';
}


// Show or hide an error under a field
function setError(input, message) {
  const errorBox = document.getElementById(input.id + 'Error');
  errorBox.textContent = message;
  input.classList.toggle('is-invalid', message !== '');
}

// Accepts a username or an email address. Returns an error message, or '' when fine.
function checkIdentifier() {
  const value = emailInput.value.trim();
  if (value === '') return 'Username or email is required.';

  // if it contains @ it is meant to be an email, so it must be a proper one
  if (value.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Please enter a valid email address.';
  }

  // anything else is treated as a username
  return '';
}

function checkPassword() {
  if (passwordInput.value === '') return 'Password is required.';
  return '';
}

// Check a field as the user types
emailInput.addEventListener('input', () => setError(emailInput, checkIdentifier()));
passwordInput.addEventListener('input', () => setError(passwordInput, checkPassword()));

// Show / Hide password button
document.querySelectorAll('.toggle-password').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.target);
    const hidden = target.type === 'password';
    target.type = hidden ? 'text' : 'password';
    button.textContent = hidden ? 'Hide' : 'Show';
  });
});

// On submit
form.addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading

  // Admin sign-in (frontend demo only; the real check will be on the server)
  if (emailInput.value.trim().toLowerCase() === 'admin' && passwordInput.value === 'admin@23') {
    sessionStorage.setItem('subtrack_role', 'admin');
    window.location.href = '/admin-dashboard.html';
    return;
  }

  const identifierError = checkIdentifier();
  const passwordError = checkPassword();
  setError(emailInput, identifierError);
  setError(passwordInput, passwordError);

  if (identifierError !== '' || passwordError !== '') {
    formMessage.className = 'alert d-none';
    return;
  }

  // Backend will be connected here later (POST /api/auth/login)
  formMessage.className = 'alert alert-success';
  formMessage.textContent = 'Login successful! Opening your dashboard...';
  setTimeout(() => {
    window.location.href = '/dashboard.html';
  }, 800);
});