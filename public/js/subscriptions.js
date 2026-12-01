// Subscriptions list page: search, filter, sort, delete.
// SAMPLE_SUBS will be replaced by data from the backend (GET /api/subscriptions) later.

// ---------- Helpers ----------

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

function daysUntil(text) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseDate(text) - today) / 86400000);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function money(amount, currency) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency }).format(amount);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

// Cost per month (SRS 7.1)
function monthlyEquivalent(sub) {
  if (sub.billingCycle === 'Monthly') return sub.amount;
  if (sub.billingCycle === 'Quarterly') return sub.amount / 3;
  if (sub.billingCycle === 'Yearly') return sub.amount / 12;
  return sub.amount / (sub.customBillingDays / 30);
}

function cycleText(sub) {
  return sub.billingCycle === 'Custom' ? 'Every ' + sub.customBillingDays + ' days' : sub.billingCycle;
}

function renewalText(sub) {
  if (sub.status !== 'Active') return '<span class="text-muted">—</span>';
  const days = daysUntil(sub.nextRenewalDate);
  const date = parseDate(sub.nextRenewalDate)
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  let note;
  if (days < 0) note = 'Overdue';
  else if (days === 0) note = 'Today';
  else if (days === 1) note = 'Tomorrow';
  else note = 'In ' + days + ' days';
  return date + '<div class="row-sub">' + note + '</div>';
}

// ---------- Sample data ----------

let subscriptions = [
  { id: 1, serviceName: 'Netflix',     category: 'Entertainment',        amount: 649,  currency: 'INR', billingCycle: 'Monthly',   nextRenewalDate: addDays(3),  status: 'Active' },
  { id: 2, serviceName: 'Spotify',     category: 'Music',                amount: 119,  currency: 'INR', billingCycle: 'Monthly',   nextRenewalDate: addDays(9),  status: 'Active' },
  { id: 3, serviceName: 'Google One',  category: 'Cloud Storage',        amount: 130,  currency: 'INR', billingCycle: 'Monthly',   nextRenewalDate: addDays(14), status: 'Active' },
  { id: 4, serviceName: 'Dropbox Plus',category: 'Cloud Storage',        amount: 11.99,currency: 'USD', billingCycle: 'Monthly',   nextRenewalDate: addDays(21), status: 'Active' },
  { id: 5, serviceName: 'Canva Pro',   category: 'Software/Productivity',amount: 3999, currency: 'INR', billingCycle: 'Yearly',    nextRenewalDate: addDays(60), status: 'Active' },
  { id: 6, serviceName: 'Coursera Plus',category: 'Education',           amount: 4800, currency: 'INR', billingCycle: 'Yearly',    nextRenewalDate: addDays(120),status: 'Active' },
  { id: 7, serviceName: 'Xbox Game Pass',category: 'Gaming',             amount: 549,  currency: 'INR', billingCycle: 'Monthly',   nextRenewalDate: addDays(30), status: 'Paused' },
  { id: 8, serviceName: 'Audible',     category: 'Entertainment',        amount: 199,  currency: 'INR', billingCycle: 'Custom', customBillingDays: 45, nextRenewalDate: addDays(10), status: 'Cancelled' }
];

// ---------- Page elements ----------

const byId = (id) => document.getElementById(id);
const searchBox = byId('searchBox');
const statusFilter = byId('statusFilter');
const categoryFilter = byId('categoryFilter');
const currencyFilter = byId('currencyFilter');
const sortBy = byId('sortBy');

// Fill the currency filter with the currencies that are actually used
function fillCurrencyFilter() {
  const used = [...new Set(subscriptions.map((s) => s.currency))].sort();
  currencyFilter.innerHTML = '<option value="">All currencies</option>' +
    used.map((c) => '<option>' + c + '</option>').join('');
}

// ---------- Filter + sort ----------

function getVisible() {
  const text = searchBox.value.trim().toLowerCase();

  const list = subscriptions.filter((s) =>
    (text === '' || s.serviceName.toLowerCase().includes(text)) &&
    (statusFilter.value === '' || s.status === statusFilter.value) &&
    (categoryFilter.value === '' || s.category === categoryFilter.value) &&
    (currencyFilter.value === '' || s.currency === currencyFilter.value)
  );

  list.sort((a, b) => {
    if (sortBy.value === 'name') return a.serviceName.localeCompare(b.serviceName);
    if (sortBy.value === 'amount') return b.amount - a.amount;
    return parseDate(a.nextRenewalDate) - parseDate(b.nextRenewalDate);
  });
  return list;
}

// ---------- Draw the page ----------

function render() {
  const list = getVisible();

  byId('subRows').innerHTML = list.map((s) => `
    <tr>
      <td><div class="row-title">${escapeHtml(s.serviceName)}</div></td>
      <td>${escapeHtml(s.category)}</td>
      <td class="fw-semibold">${money(s.amount, s.currency)}</td>
      <td>${cycleText(s)}</td>
      <td>${renewalText(s)}</td>
      <td><span class="status-pill status-${s.status.toLowerCase()}">${s.status}</span></td>
      <td class="text-end text-nowrap">
        <a href="/subscription-form.html?id=${s.id}" class="icon-btn" title="Edit" aria-label="Edit ${escapeHtml(s.serviceName)}">
          <i class="bi bi-pencil"></i>
        </a>
        <button type="button" class="icon-btn icon-btn-danger" data-delete="${s.id}" title="Delete" aria-label="Delete ${escapeHtml(s.serviceName)}">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');

  byId('emptyNote').classList.toggle('d-none', list.length > 0);
  byId('emptyNote').textContent = subscriptions.length === 0
    ? 'You have no subscriptions yet. Click "Add subscription" to start.'
    : 'No subscriptions match your search.';

  // Monthly total of active subscriptions, one total per currency (no conversion)
  const totals = {};
  subscriptions.filter((s) => s.status === 'Active').forEach((s) => {
    totals[s.currency] = (totals[s.currency] || 0) + monthlyEquivalent(s);
  });
  const totalText = Object.keys(totals).map((c) => money(round2(totals[c]), c)).join(' + ');
  byId('totalLine').innerHTML = 'Showing <strong>' + list.length + '</strong> of ' + subscriptions.length +
    ' subscriptions' + (totalText ? ' · Monthly cost of active ones: <strong>' + totalText + '</strong>' : '');
}

// ---------- Delete with confirmation ----------

const deleteModal = new bootstrap.Modal(byId('deleteModal'));
let idToDelete = null;

byId('subRows').addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  idToDelete = Number(button.dataset.delete);
  const sub = subscriptions.find((s) => s.id === idToDelete);
  byId('deleteText').textContent = 'This will remove "' + sub.serviceName + '" from your list. This cannot be undone.';
  deleteModal.show();
});

byId('confirmDelete').addEventListener('click', () => {
  // Backend will be connected here later (DELETE /api/subscriptions/:id)
  subscriptions = subscriptions.filter((s) => s.id !== idToDelete);
  deleteModal.hide();
  fillCurrencyFilter();
  render();
});

// ---------- Events ----------

[searchBox, statusFilter, categoryFilter, currencyFilter, sortBy].forEach((el) => {
  el.addEventListener('input', render);
});

fillCurrencyFilter();
render();