// Shared helpers and SAMPLE users for the admin pages.
// Later the users come from the backend (GET /api/admin/users) and show every
// person who has registered. The admin never sees passwords.

const byId = (id) => document.getElementById(id);

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function money(amount, currency) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency }).format(amount);
}

function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function parseDate(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function daysAgo(text) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today - parseDate(text)) / 86400000);
}

function formatLong(text) {
  return parseDate(text).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function agoText(days) {
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return days + ' days ago';
}

function initialsOf(name) {
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

// ---------- Sample users ----------
// joined / lastLogin are dates, subscriptions and trials are counts,
// spend is the monthly cost per currency.

let users = [
  { id: 1,  name: 'Siva',            email: 'siva@example.com',            joined: addDays(-150), lastLogin: addDays(0),   subscriptions: 6, trials: 2, spend: { INR: 1631.25, USD: 11.99 }, status: 'Active' },
  { id: 2,  name: 'Aarav Menon',     email: 'aarav.menon@example.com',     joined: addDays(-3),   lastLogin: addDays(-1),  subscriptions: 3, trials: 1, spend: { INR: 899 },                 status: 'Active' },
  { id: 3,  name: 'Diya Nair',       email: 'diya.nair@example.com',       joined: addDays(-9),   lastLogin: addDays(-2),  subscriptions: 4, trials: 0, spend: { INR: 1248 },                status: 'Active' },
  { id: 4,  name: 'Rahul Krishnan',  email: 'rahul.krishnan@example.com',  joined: addDays(-25),  lastLogin: addDays(-40), subscriptions: 2, trials: 0, spend: { INR: 768 },                 status: 'Active' },
  { id: 5,  name: 'Meera Iyer',      email: 'meera.iyer@example.com',      joined: addDays(-38),  lastLogin: addDays(-5),  subscriptions: 5, trials: 1, spend: { INR: 2310, USD: 9.99 },     status: 'Active' },
  { id: 6,  name: 'Arjun Pillai',    email: 'arjun.pillai@example.com',    joined: addDays(-52),  lastLogin: addDays(-12), subscriptions: 2, trials: 0, spend: { INR: 598 },                 status: 'Active' },
  { id: 7,  name: 'Sneha Varma',     email: 'sneha.varma@example.com',     joined: addDays(-71),  lastLogin: addDays(-1),  subscriptions: 7, trials: 2, spend: { INR: 3120, USD: 22 },       status: 'Active' },
  { id: 8,  name: 'Kiran Das',       email: 'kiran.das@example.com',       joined: addDays(-96),  lastLogin: addDays(-60), subscriptions: 1, trials: 0, spend: { INR: 199 },                 status: 'Blocked' },
  { id: 9,  name: 'Anjali Raj',      email: 'anjali.raj@example.com',      joined: addDays(-120), lastLogin: addDays(-3),  subscriptions: 4, trials: 1, spend: { INR: 1450 },                status: 'Active' },
  { id: 10, name: 'Vishnu Nambiar',  email: 'vishnu.nambiar@example.com',  joined: addDays(-14),  lastLogin: addDays(0),   subscriptions: 3, trials: 0, spend: { INR: 960 },                 status: 'Active' },
  { id: 11, name: 'Fathima Noor',    email: 'fathima.noor@example.com',    joined: addDays(-160), lastLogin: addDays(-8),  subscriptions: 6, trials: 0, spend: { INR: 2780, USD: 14 },       status: 'Active' },
  { id: 12, name: 'Joseph Mathew',   email: 'joseph.mathew@example.com',   joined: addDays(-18),  lastLogin: addDays(-20), subscriptions: 2, trials: 1, spend: { INR: 540 },                 status: 'Active' }
];