// Reports page: monthly charge report with CSV download and print.
// The charge list will come from the backend later (GET /api/reports?month=...),
// built from the RenewalHistory collection.

const byId = (id) => document.getElementById(id);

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

function pad(n) {
  return String(n).padStart(2, '0');
}

function isoDate(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

// ---------- Sample data ----------
// Monthly plans are charged every month on "day". Yearly plans only in "month" (0 = January).

const SAMPLE_SUBS = [
  { name: 'Netflix',       category: 'Entertainment',         amount: 649,   currency: 'INR', cycle: 'Monthly', day: 5 },
  { name: 'Spotify',       category: 'Music',                 amount: 119,   currency: 'INR', cycle: 'Monthly', day: 11 },
  { name: 'Google One',    category: 'Cloud Storage',         amount: 130,   currency: 'INR', cycle: 'Monthly', day: 16 },
  { name: 'Dropbox Plus',  category: 'Cloud Storage',         amount: 11.99, currency: 'USD', cycle: 'Monthly', day: 23 },
  { name: 'Canva Pro',     category: 'Software/Productivity', amount: 3999,  currency: 'INR', cycle: 'Yearly',  day: 31, month: 0 },
  { name: 'Coursera Plus', category: 'Education',             amount: 4800,  currency: 'INR', cycle: 'Yearly',  day: 31, month: 2 }
];

// Build the charges of the last 12 months (only charges up to today)
function buildCharges() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const list = [];

  for (let i = 0; i < 12; i++) {
    const y = new Date(today.getFullYear(), today.getMonth() - i, 1).getFullYear();
    const m = new Date(today.getFullYear(), today.getMonth() - i, 1).getMonth();
    const lastDay = new Date(y, m + 1, 0).getDate();

    SAMPLE_SUBS.forEach((s) => {
      if (s.cycle === 'Yearly' && s.month !== m) return;
      const date = new Date(y, m, Math.min(s.day, lastDay)); // 31 becomes 30 or 28 in short months
      if (date > today) return;
      list.push({
        date: date,
        monthKey: y + '-' + pad(m + 1),
        service: s.name,
        category: s.category,
        amount: s.amount,
        currency: s.currency
      });
    });
  }
  return list.sort((a, b) => a.date - b.date);
}

const CHARGES = buildCharges();

// ---------- Month and currency lists ----------

function monthOptions() {
  const now = new Date();
  const list = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    list.push({
      key: d.getFullYear() + '-' + pad(d.getMonth() + 1),
      label: d.toLocaleString('en-IN', { month: 'long', year: 'numeric' }) + (i === 0 ? ' (so far)' : '')
    });
  }
  return list;
}

const MONTHS = monthOptions();

byId('monthSelect').innerHTML = MONTHS.map((m) => '<option value="' + m.key + '">' + m.label + '</option>').join('');
byId('monthSelect').value = MONTHS[1].key; // start with last month, which is complete

const currencies = [...new Set(SAMPLE_SUBS.map((s) => s.currency))].sort();
byId('currencySelect').innerHTML = currencies.map((c) => '<option>' + c + '</option>').join('');
byId('currencySelect').value = currencies.includes('INR') ? 'INR' : currencies[0];

// ---------- Calculations ----------

function chargesFor(monthKey, currency) {
  return CHARGES.filter((c) => c.monthKey === monthKey && c.currency === currency);
}

function total(list) {
  return round2(list.reduce((sum, c) => sum + c.amount, 0));
}

function previousMonthKey(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1);
}

// ---------- Draw the page ----------

function renderStats(currency, list, monthKey) {
  const sum = total(list);
  const prev = total(chargesFor(previousMonthKey(monthKey), currency));

  let changeValue = '—';
  let changeSub = 'No charges in the month before';
  if (prev > 0) {
    const diff = round2(sum - prev);
    const percent = Math.round((diff / prev) * 100);
    if (diff === 0) {
      changeValue = 'No change';
      changeSub = 'Same as last month';
    } else {
      changeValue = (diff > 0 ? '+' : '−') + money(Math.abs(diff), currency);
      changeSub = (diff > 0 ? '+' : '−') + Math.abs(percent) + '% compared with last month';
    }
  }

  const cards = [
    { label: 'Total charged', value: money(sum, currency), icon: 'bi-cash-stack' },
    { label: 'Number of charges', value: list.length, icon: 'bi-receipt' },
    { label: 'Change vs last month', value: changeValue, sub: changeSub, icon: 'bi-arrow-left-right' }
  ];

  byId('reportStats').innerHTML = cards.map((c) => `
    <div class="col-md-4">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi ${c.icon}"></i></div>
        <div>
          <div class="stat-label">${c.label}</div>
          <div class="stat-value">${c.value}</div>
          ${c.sub ? '<div class="stat-sub">' + c.sub + '</div>' : ''}
        </div>
      </div>
    </div>`).join('');
}

function renderTable(currency, list) {
  byId('chargeRows').innerHTML = list.map((c) => `
    <tr>
      <td>${c.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
      <td class="row-title">${escapeHtml(c.service)}</td>
      <td>${escapeHtml(c.category)}</td>
      <td class="text-end fw-semibold">${money(c.amount, currency)}</td>
    </tr>`).join('');

  byId('chargeTotal').innerHTML = list.length === 0 ? '' : `
    <tr class="total-row">
      <td colspan="3" class="fw-bold">Total</td>
      <td class="text-end fw-bold">${money(total(list), currency)}</td>
    </tr>`;

  byId('noCharges').classList.toggle('d-none', list.length > 0);
}

function renderCategories(currency, list) {
  const byCategory = {};
  list.forEach((c) => { byCategory[c.category] = (byCategory[c.category] || 0) + c.amount; });
  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const biggest = rows.length ? rows[0][1] : 1;

  byId('categoryBars').innerHTML = rows.map(([name, value]) => `
    <div class="cat-row">
      <div class="d-flex justify-content-between">
        <span>${escapeHtml(name)}</span>
        <span class="fw-semibold">${money(round2(value), currency)}</span>
      </div>
      <div class="cat-track"><div class="cat-fill" style="width: ${Math.round((value / biggest) * 100)}%"></div></div>
    </div>`).join('');

  byId('noCategories').classList.toggle('d-none', rows.length > 0);
}

function render() {
  const monthKey = byId('monthSelect').value;
  const currency = byId('currencySelect').value;
  const list = chargesFor(monthKey, currency);
  const monthLabel = MONTHS.find((m) => m.key === monthKey).label;

  byId('printTitle').textContent = 'SubTrack report: ' + monthLabel + ' (' + currency + ')';
  renderStats(currency, list, monthKey);
  renderTable(currency, list);
  renderCategories(currency, list);
}

// ---------- CSV download ----------

// A text cell: wrapped in quotes, and a leading = + - @ is neutralised so Excel cannot run it as a formula
function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function downloadCsv(filename, list) {
  const lines = ['Date,Service,Category,Currency,Amount'];
  list.forEach((c) => {
    lines.push([isoDate(c.date), csvCell(c.service), csvCell(c.category), c.currency, c.amount.toFixed(2)].join(','));
  });

  // The BOM at the start helps Excel read the file correctly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

byId('downloadMonth').addEventListener('click', () => {
  const monthKey = byId('monthSelect').value;
  const currency = byId('currencySelect').value;
  downloadCsv('subtrack-report-' + monthKey + '-' + currency + '.csv', chargesFor(monthKey, currency));
});

byId('downloadAll').addEventListener('click', () => {
  downloadCsv('subtrack-all-charges.csv', CHARGES);
});

byId('printBtn').addEventListener('click', () => window.print());

byId('monthSelect').addEventListener('change', render);
byId('currencySelect').addEventListener('change', render);

render();