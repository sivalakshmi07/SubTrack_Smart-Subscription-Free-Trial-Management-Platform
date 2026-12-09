// Dashboard page. It uses SAMPLE data for now.
// Later we replace the SAMPLE_ lists with data fetched from the backend API.

// ---------- Helper functions ----------

// A date that is n days from today (time set to midnight)
function addDays(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}

// How many days from today until a date
function daysUntil(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date - today) / 86400000);
}

// Format an amount with its currency symbol, e.g. ₹649 or $11.99
function money(amount, currency) {
  const whole = Number.isInteger(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2
  }).format(amount);
}

// Round to 2 decimals so totals have no floating-point errors
function round2(value) {
  return Math.round(value * 100) / 100;
}

// Monthly equivalent = amount / months in the billing cycle (see SRS section 7.1)
function monthlyEquivalent(sub) {
  if (sub.cycle === 'Custom') return (sub.amount * 30) / sub.customDays;
  const months = { Monthly: 1, Quarterly: 3, Yearly: 12 };
  return sub.amount / months[sub.cycle];
}

function formatDate(date) {
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// Stops user text from being treated as HTML (important for security)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function daysLabel(days) {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return 'In ' + days + ' days';
}

// ---------- Sample data ----------

const SAMPLE_SUBSCRIPTIONS = [
  { name: 'Netflix',       category: 'Entertainment',         amount: 649,   currency: 'INR', cycle: 'Monthly', nextRenewal: addDays(3),  status: 'Active' },
  { name: 'Spotify',       category: 'Music',                 amount: 119,   currency: 'INR', cycle: 'Monthly', nextRenewal: addDays(8),  status: 'Active' },
  { name: 'Google One',    category: 'Cloud Storage',         amount: 130,   currency: 'INR', cycle: 'Monthly', nextRenewal: addDays(12), status: 'Active' },
  { name: 'Dropbox Plus',  category: 'Cloud Storage',         amount: 11.99, currency: 'USD', cycle: 'Monthly', nextRenewal: addDays(18), status: 'Active' },
  { name: 'Canva Pro',     category: 'Software/Productivity', amount: 3999,  currency: 'INR', cycle: 'Yearly',  nextRenewal: addDays(60), status: 'Active' },
  { name: 'Coursera Plus', category: 'Education',             amount: 4800,  currency: 'INR', cycle: 'Yearly',  nextRenewal: addDays(95), status: 'Active' }
];

const SAMPLE_TRIALS = [
  { name: 'Notion Plus',    trialEnd: addDays(3) },
  { name: 'Duolingo Super', trialEnd: addDays(11) }
];

const SAMPLE_INSIGHTS = [
  { type: 'Free trial', text: 'Your Notion Plus trial expires in 3 days.',                         level: 'amber' },
  { type: 'Unused',     text: 'You have not used Canva Pro for 34 days. Consider reviewing it.',   level: 'red' },
  { type: 'Savings',    text: 'Reviewing unused plans could save about ₹333 a month.',             level: 'green' }
];

// ---------- Calculations ----------

const activeSubs = SAMPLE_SUBSCRIPTIONS.filter((s) => s.status === 'Active');

// Monthly total for each currency, for example { INR: 1631.25, USD: 11.99 }
function totalsByCurrency(subs) {
  const totals = {};
  subs.forEach((s) => {
    totals[s.currency] = (totals[s.currency] || 0) + monthlyEquivalent(s);
  });
  return totals;
}

// ---------- Rendering ----------

function renderGreeting() {
  document.getElementById('greeting').textContent = 'Welcome back, ' + currentUser.name;
}

function renderMetrics() {
  const monthly = totalsByCurrency(activeSubs);

  const monthlyLines = Object.entries(monthly)
    .map(([cur, val]) => '<div>' + money(round2(val), cur) + '</div>')
    .join('');
  const yearlyLines = Object.entries(monthly)
    .map(([cur, val]) => '<div>' + money(round2(val * 12), cur) + '</div>')
    .join('');

  const categories = new Set(activeSubs.map((s) => s.category)).size;
  const nextTrial = Math.min(...SAMPLE_TRIALS.map((t) => daysUntil(t.trialEnd)));

  const cards = [
    { icon: 'bi-calendar-month', label: 'Monthly spend',        value: monthlyLines,          sub: 'Monthly equivalent' },
    { icon: 'bi-graph-up',       label: 'Yearly spend',         value: yearlyLines,           sub: 'Annualized cost' },
    { icon: 'bi-collection',     label: 'Active subscriptions', value: activeSubs.length,     sub: 'In ' + categories + ' categories' },
    { icon: 'bi-hourglass-split',label: 'Free trials',          value: SAMPLE_TRIALS.length,  sub: 'Next ends ' + daysLabel(nextTrial).toLowerCase() }
  ];

  document.getElementById('metrics').innerHTML = cards.map((c) => `
    <div class="col-6 col-xl-3">
      <div class="metric-card">
        <div class="metric-label"><i class="bi ${c.icon}"></i>${c.label}</div>
        <div class="metric-value">${c.value}</div>
        <div class="metric-sub">${c.sub}</div>
      </div>
    </div>`).join('');
}

function renderUpcoming() {
  const upcoming = activeSubs
    .filter((s) => daysUntil(s.nextRenewal) <= 30)
    .sort((a, b) => a.nextRenewal - b.nextRenewal)
    .slice(0, 5);

  const box = document.getElementById('upcoming');
  if (upcoming.length === 0) {
    box.innerHTML = '<p class="empty-note">No payments in the next 30 days.</p>';
    return;
  }

  box.innerHTML = upcoming.map((s) => {
    const days = daysUntil(s.nextRenewal);
    const pill = days <= 3 ? 'pill-amber' : 'pill-green';
    return `
      <div class="list-row">
        <div>
          <p class="row-title">${escapeHtml(s.name)}</p>
          <p class="row-sub">${formatDate(s.nextRenewal)} · ${s.cycle}</p>
        </div>
        <div class="text-end">
          <p class="row-title">${money(s.amount, s.currency)}</p>
          <span class="pill ${pill}">${daysLabel(days)}</span>
        </div>
      </div>`;
  }).join('');
}

function renderTrials() {
  const box = document.getElementById('trials');
  if (SAMPLE_TRIALS.length === 0) {
    box.innerHTML = '<p class="empty-note">No free trials running. Add one so you never get charged by surprise.</p>';
    return;
  }

  box.innerHTML = SAMPLE_TRIALS.map((t) => {
    const days = daysUntil(t.trialEnd);
    const pill = days <= 3 ? 'pill-red' : days <= 7 ? 'pill-amber' : 'pill-green';
    return `
      <div class="list-row">
        <div>
          <p class="row-title">${escapeHtml(t.name)}</p>
          <p class="row-sub">Ends ${formatDate(t.trialEnd)}</p>
        </div>
        <span class="pill ${pill}">${days} days left</span>
      </div>`;
  }).join('');
}

function renderInsights() {
  document.getElementById('insights').innerHTML = SAMPLE_INSIGHTS.map((i) => `
    <div class="list-row">
      <p class="row-title fw-normal mb-0">${escapeHtml(i.text)}</p>
      <span class="pill pill-${i.level}">${i.type}</span>
    </div>`).join('');
}

function renderCategoryChart() {
  // The chart shows one currency at a time. For now: INR.
  const inr = activeSubs.filter((s) => s.currency === 'INR');
  const byCategory = {};
  inr.forEach((s) => {
    byCategory[s.category] = (byCategory[s.category] || 0) + monthlyEquivalent(s);
  });

  new Chart(document.getElementById('categoryChart'), {
    type: 'doughnut',
    data: {
      labels: Object.keys(byCategory),
      datasets: [{
        data: Object.values(byCategory).map(round2),
        backgroundColor: ['#4a762a', '#7fa35a', '#a9c58a', '#223014', '#cfdcc0', '#8a9a7b'],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  });
  
}

renderGreeting();
renderMetrics();
renderUpcoming();
renderTrials();
renderInsights();
renderCategoryChart();
