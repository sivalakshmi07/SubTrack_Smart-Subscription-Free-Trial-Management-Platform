// Usage tracking page: log usage, show last used / uses / cost per use, flag unused ones.
// SAMPLE data will be replaced by backend data later
// (GET /api/subscriptions, GET and POST /api/usage).

const byId = (id) => document.getElementById(id);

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

// How many days ago was this date? (0 = today)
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

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function money(amount, currency) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency }).format(amount);
}

function monthlyEquivalent(sub) {
  if (sub.billingCycle === 'Monthly') return sub.amount;
  if (sub.billingCycle === 'Quarterly') return sub.amount / 3;
  if (sub.billingCycle === 'Yearly') return sub.amount / 12;
  return sub.amount / (sub.customBillingDays / 30);
}

const UNUSED_DAYS = 30; // SRS default: flag after 30 days without use

// ---------- Sample data ----------

const subscriptions = [
  { id: 1, serviceName: 'Netflix',       amount: 649,   currency: 'INR', billingCycle: 'Monthly' },
  { id: 2, serviceName: 'Spotify',       amount: 119,   currency: 'INR', billingCycle: 'Monthly' },
  { id: 3, serviceName: 'Google One',    amount: 130,   currency: 'INR', billingCycle: 'Monthly' },
  { id: 4, serviceName: 'Dropbox Plus',  amount: 11.99, currency: 'USD', billingCycle: 'Monthly' },
  { id: 5, serviceName: 'Canva Pro',     amount: 3999,  currency: 'INR', billingCycle: 'Yearly' },
  { id: 6, serviceName: 'Coursera Plus', amount: 4800,  currency: 'INR', billingCycle: 'Yearly' }
];

// For each subscription: how many days ago it was used
const SAMPLE_USE_DAYS = {
  1: [1, 2, 4, 5, 8, 12, 16, 20],
  2: [35, 41, 50],
  3: [3, 10, 22],
  4: [40, 70],
  5: [6, 19],
  6: [2, 9, 13, 18, 25]
};

let usageRecords = [];
let nextId = 1;
Object.keys(SAMPLE_USE_DAYS).forEach((subId) => {
  SAMPLE_USE_DAYS[subId].forEach((d) => {
    usageRecords.push({ id: nextId++, subId: Number(subId), date: addDays(-d), note: '' });
  });
});

// ---------- Calculations ----------

function summarise(sub) {
  const records = usageRecords.filter((r) => r.subId === sub.id);
  const ages = records.map((r) => daysAgo(r.date));
  const sinceLast = ages.length ? Math.min(...ages) : null;
  const uses30 = ages.filter((a) => a >= 0 && a <= 30).length;

  let status = 'In use';
  if (sinceLast === null || sinceLast >= UNUSED_DAYS) status = 'Unused';
  else if (uses30 <= 1) status = 'Rarely used';

  return { sub, sinceLast, uses30, status };
}

// ---------- Draw the page ----------

const STATUS_CLASS = { 'In use': 'status-active', 'Rarely used': 'days-soon', 'Unused': 'days-urgent' };

function renderSummary() {
  // Unused ones first, then the longest since last use
  const rows = subscriptions.map(summarise).sort((a, b) => (b.sinceLast ?? 9999) - (a.sinceLast ?? 9999));

  byId('usageRows').innerHTML = rows.map((r) => {
    const monthly = monthlyEquivalent(r.sub);
    const costPerUse = r.uses30 > 0
      ? money(monthly / r.uses30, r.sub.currency)
      : '<span class="text-muted">—</span>';
    const lastUsed = r.sinceLast === null
      ? '<span class="text-muted">Never logged</span>'
      : agoText(r.sinceLast);

    return `
      <tr>
        <td><div class="row-title">${escapeHtml(r.sub.serviceName)}</div>
            <div class="row-sub">${money(monthly, r.sub.currency)} / month</div></td>
        <td>${lastUsed}</td>
        <td class="fw-semibold">${r.uses30}</td>
        <td>${costPerUse}</td>
        <td><span class="${r.status === 'In use' ? 'status-pill' : 'days-badge'} ${STATUS_CLASS[r.status]}">${r.status}</span></td>
      </tr>`;
  }).join('');

  const unused = rows.filter((r) => r.status === 'Unused');
  byId('usageSummary').innerHTML = unused.length === 0
    ? 'Great, you have used all your subscriptions in the last ' + UNUSED_DAYS + ' days.'
    : '<strong>' + unused.length + '</strong> subscription' + (unused.length > 1 ? 's have' : ' has') +
      ' not been used for ' + UNUSED_DAYS + ' days or more: ' +
      unused.map((r) => '<strong>' + escapeHtml(r.sub.serviceName) + '</strong>').join(', ') +
      '. Consider cancelling to save money.';
}

function renderRecent() {
  const recent = [...usageRecords].sort((a, b) => parseDate(b.date) - parseDate(a.date) || b.id - a.id).slice(0, 8);

  byId('recentList').innerHTML = recent.map((r) => {
    const sub = subscriptions.find((s) => s.id === r.subId);
    return `
      <div class="usage-row">
        <div>
          <span class="row-title">${escapeHtml(sub.serviceName)}</span>
          ${r.note ? '<span class="row-sub"> · ' + escapeHtml(r.note) + '</span>' : ''}
          <div class="row-sub">${formatLong(r.date)} · ${agoText(daysAgo(r.date))}</div>
        </div>
        <button type="button" class="icon-btn icon-btn-danger" data-delete="${r.id}" title="Delete" aria-label="Delete usage record">
          <i class="bi bi-trash"></i>
        </button>
      </div>`;
  }).join('');

  byId('recentEmpty').classList.toggle('d-none', recent.length > 0);
}

function render() {
  renderSummary();
  renderRecent();
}

// ---------- The form ----------

byId('usageSub').innerHTML = '<option value="">Select a subscription</option>' +
  subscriptions.map((s) => '<option value="' + s.id + '">' + escapeHtml(s.serviceName) + '</option>').join('');
byId('usageDate').value = addDays(0);
byId('usageDate').max = addDays(0); // cannot log usage in the future

function setError(id, message) {
  byId(id + 'Error').textContent = message;
  byId(id).classList.toggle('is-invalid', message !== '');
}

byId('usageForm').addEventListener('submit', (event) => {
  event.preventDefault();
  setError('usageSub', '');
  setError('usageDate', '');
  byId('usageMessage').classList.add('d-none');

  let ok = true;
  if (byId('usageSub').value === '') { setError('usageSub', 'Choose a subscription.'); ok = false; }
  const date = byId('usageDate').value;
  if (!date) { setError('usageDate', 'Choose the date.'); ok = false; }
  else if (daysAgo(date) < 0) { setError('usageDate', 'The date cannot be in the future.'); ok = false; }
  if (!ok) return;

  // Backend will be connected here later (POST /api/usage)
  const sub = subscriptions.find((s) => s.id === Number(byId('usageSub').value));
  usageRecords.push({ id: nextId++, subId: sub.id, date: date, note: byId('usageNote').value.trim() });

  byId('usageMessage').textContent = 'Logged usage of ' + sub.serviceName + '.';
  byId('usageMessage').classList.remove('d-none');
  byId('usageNote').value = '';
  render();
});

// Delete one usage record (event delegation)
byId('recentList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  usageRecords = usageRecords.filter((r) => r.id !== Number(button.dataset.delete));
  render();
});

render();