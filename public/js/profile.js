// Profile page: account details, password, preferences, reminders, delete account.
// The profile data will come from the backend later (GET /api/users/me and PUT calls).

const byId = (id) => document.getElementById(id);

// ---------- Sample data ----------

const profile = {
  name: 'Siva',
  email: 'siva@example.com',
  defaultCurrency: 'INR',
  spendingLimit: 2000,
  unusedDays: 30,
  trialDays: 3,
  emailReminders: true,
  renewalDays: [7, 3, 1]
};

// ---------- Helpers ----------

function setError(id, message) {
  byId(id + 'Error').textContent = message;
  const input = byId(id);
  if (input) input.classList.toggle('is-invalid', message !== '');
}

function showMessage(id, text) {
  const box = byId(id);
  box.textContent = text;
  box.classList.remove('d-none');
  setTimeout(() => box.classList.add('d-none'), 4000);
}

function initialsOf(name) {
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function isWholeNumberBetween(value, min, max) {
  const n = Number(value);
  return value !== '' && Number.isInteger(n) && n >= min && n <= max;
}

// ---------- Fill the page ----------

function fillHeader() {
  byId('profileAvatar').textContent = initialsOf(profile.name);
  byId('profileName').textContent = profile.name;
  byId('profileEmail').textContent = profile.email;
}

function fillForms() {
  byId('name').value = profile.name;
  byId('email').value = profile.email;

  byId('defaultCurrency').value = profile.defaultCurrency;
  byId('spendingLimit').value = profile.spendingLimit;
  byId('unusedDays').value = profile.unusedDays;
  byId('trialDays').value = profile.trialDays;

  byId('emailReminders').checked = profile.emailReminders;
  document.querySelectorAll('.renewal-day').forEach((box) => {
    box.checked = profile.renewalDays.includes(Number(box.value));
  });
}

// ---------- 1. Account details ----------

byId('accountForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = byId('name').value.trim();

  if (name.length < 2 || name.length > 50) {
    setError('name', 'Enter your name (2 to 50 characters).');
    return;
  }
  setError('name', '');

  // Backend will be connected here later (PUT /api/users/me)
  profile.name = name;
  fillHeader();
  showMessage('accountMessage', 'Your details were saved.');
});

// ---------- 2. Change password ----------

byId('passwordForm').addEventListener('submit', (event) => {
  event.preventDefault();
  ['currentPassword', 'newPassword', 'confirmPassword'].forEach((id) => setError(id, ''));

  const current = byId('currentPassword').value;
  const next = byId('newPassword').value;
  const confirm = byId('confirmPassword').value;
  let ok = true;

  if (current === '') { setError('currentPassword', 'Enter your current password.'); ok = false; }

  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/[0-9]/.test(next)) {
    setError('newPassword', 'Use at least 8 characters with a letter and a number.');
    ok = false;
  } else if (next === current) {
    setError('newPassword', 'The new password must be different from the current one.');
    ok = false;
  }

  if (confirm !== next) { setError('confirmPassword', 'The passwords do not match.'); ok = false; }
  if (!ok) return;

  // Backend will be connected here later (PUT /api/users/me/password).
  // The server checks the current password and stores only a bcrypt hash of the new one.
  byId('passwordForm').reset();
  showMessage('passwordMessage', 'Your password was changed.');
});

// ---------- 3. Preferences ----------

byId('prefForm').addEventListener('submit', (event) => {
  event.preventDefault();
  ['spendingLimit', 'unusedDays', 'trialDays'].forEach((id) => setError(id, ''));
  let ok = true;

  if (!(Number(byId('spendingLimit').value) >= 1)) { setError('spendingLimit', 'Enter a limit of 1 or more.'); ok = false; }
  if (!isWholeNumberBetween(byId('unusedDays').value, 1, 365)) { setError('unusedDays', 'Enter a whole number from 1 to 365.'); ok = false; }
  if (!isWholeNumberBetween(byId('trialDays').value, 1, 30)) { setError('trialDays', 'Enter a whole number from 1 to 30.'); ok = false; }
  if (!ok) return;

  // Backend will be connected here later (PUT /api/users/me/settings)
  profile.defaultCurrency = byId('defaultCurrency').value;
  profile.spendingLimit = Number(byId('spendingLimit').value);
  profile.unusedDays = Number(byId('unusedDays').value);
  profile.trialDays = Number(byId('trialDays').value);
  showMessage('prefMessage', 'Your preferences were saved.');
});

// ---------- 4. Reminders ----------

byId('reminderForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const days = [...document.querySelectorAll('.renewal-day')]
    .filter((box) => box.checked)
    .map((box) => Number(box.value));

  if (days.length === 0) {
    byId('renewalDaysError').textContent = 'Choose at least one reminder day.';
    return;
  }
  byId('renewalDaysError').textContent = '';

  // Backend will be connected here later (PUT /api/users/me/settings)
  profile.emailReminders = byId('emailReminders').checked;
  profile.renewalDays = days.sort((a, b) => b - a);
  showMessage('reminderMessage', 'Your reminder settings were saved.');
});

// ---------- 5. Delete account ----------

const deleteModal = new bootstrap.Modal(byId('deleteModal'));

byId('openDelete').addEventListener('click', () => {
  byId('deleteConfirmText').value = '';
  byId('confirmDelete').disabled = true;
  deleteModal.show();
});

// The delete button works only when the user has typed DELETE
byId('deleteConfirmText').addEventListener('input', () => {
  byId('confirmDelete').disabled = byId('deleteConfirmText').value.trim() !== 'DELETE';
});

byId('confirmDelete').addEventListener('click', () => {
  // Backend will be connected here later (DELETE /api/users/me), then the session is ended
  deleteModal.hide();
  showMessage('accountMessage', 'Account deleted. Taking you to the home page...');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setTimeout(() => { window.location.href = '/index.html'; }, 1500);
});

fillHeader();
fillForms();