// Analytics page: summary cards and 3 Chart.js charts for one currency at a time.
// SAMPLE_SUBS and SAMPLE_HISTORY will be replaced by backend data later
// (GET /api/subscriptions and GET /api/analytics).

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

// Cost per month (SRS 7.1)
function monthlyEquivalent(sub) {
  if (sub.billingCycle === 'Monthly') return sub.amount;
  if (sub.billingCycle === 'Quarterly') return sub.amount / 3;
  if (sub.billingCycle === 'Yearly') return sub.amount / 12;
  return sub.amount / (sub.customBillingDays / 30);
}

// ---------- Sample data ----------

const SAMPLE_SUBS = [
  { serviceName: 'Netflix',      category: 'Entertainment',         amount: 649,   currency: 'INR', billingCycle: 'Monthly' },
  { serviceName: 'Spotify',      category: 'Music',                 amount: 119,   currency: 'INR', billingCycle: 'Monthly' },
  { serviceName: 'Google One',   category: 'Cloud Storage',         amount: 130,   currency: 'INR', billingCycle: 'Monthly' },
  { serviceName: 'Dropbox Plus', category: 'Cloud Storage',         amount: 11.99, currency: 'USD', billingCycle: 'Monthly' },
  { serviceName: 'Canva Pro',    category: 'Software/Productivity', amount: 3999,  currency: 'INR', billingCycle: 'Yearly' },
  { serviceName: 'Coursera Plus',category: 'Education',             amount: 4800,  currency: 'INR', billingCycle: 'Yearly' }
];

// Spending of the 5 earlier months (oldest first). The current month is calculated.
const SAMPLE_HISTORY = {
  INR: [1180, 1180, 1231.25, 1431.25, 1631.25],
  USD: [0, 0, 11.99, 11.99, 11.99]
};

const SPENDING_LIMIT_INR = 2000; // SRS default limit

const COLORS = ['#4a762a', '#8fb36b', '#223014', '#c9a227', '#5b8db8', '#b86a5b', '#9aa593'];

// ---------- Calculations for one currency ----------

function analyse(currency) {
  const subs = SAMPLE_SUBS.filter((s) => s.currency === currency);
  const monthly = round2(subs.reduce((sum, s) => sum + monthlyEquivalent(s), 0));

  // Group by category
  const byCategory = {};
  subs.forEach((s) => {
    byCategory[s.category] = (byCategory[s.category] || 0) + monthlyEquivalent(s);
  });

  // Sort subscriptions by monthly cost, highest first
  const ranked = subs
    .map((s) => ({ name: s.serviceName, cost: round2(monthlyEquivalent(s)) }))
    .sort((a, b) => b.cost - a.cost);

  // Last 6 months: 5 earlier ones plus this month
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
    months.push(d.toLocaleString('en-US', { month: 'short' }));
  }
  const history = (SAMPLE_HISTORY[currency] || [0, 0, 0, 0, 0]).concat([monthly]);

  return { subs, monthly, byCategory, ranked, months, history };
}

// ---------- Draw the page ----------

let charts = []; // keep the charts so we can remove them before drawing new ones

function drawStatCards(currency, a) {
  const cards = [
    { label: 'Monthly cost',      value: money(a.monthly, currency),               icon: 'bi-calendar-month' },
    { label: 'Yearly projection', value: money(round2(a.monthly * 12), currency),  icon: 'bi-graph-up-arrow' },
    { label: 'Average per subscription', value: money(round2(a.monthly / a.subs.length), currency), icon: 'bi-calculator' },
    { label: 'Most expensive',    value: escapeHtml(a.ranked[0].name),             sub: money(a.ranked[0].cost, currency) + ' / month', icon: 'bi-trophy' }
  ];

  byId('statCards').innerHTML = cards.map((c) => `
    <div class="col-sm-6 col-xl-3">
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

function drawLimit(currency, a) {
  // The SRS default limit is in rupees, so only show it for INR
  const panel = byId('limitPanel');
  panel.classList.toggle('d-none', currency !== 'INR');
  if (currency !== 'INR') return;

  const percent = Math.round((a.monthly / SPENDING_LIMIT_INR) * 100);
  const bar = byId('limitBar');
  bar.style.width = Math.min(percent, 100) + '%';
  bar.className = 'progress-bar ' + (percent >= 100 ? 'bg-danger' : percent >= 80 ? 'bg-warning' : '');
  byId('limitTrack').setAttribute('aria-valuenow', Math.min(percent, 100));
  byId('limitText').innerHTML = '<strong>' + money(a.monthly, 'INR') + '</strong> of ' +
    money(SPENDING_LIMIT_INR, 'INR') + ' (' + percent + '%)';
}

function drawCharts(currency, a) {
  charts.forEach((c) => c.destroy());
  charts = [];

  const tooltipMoney = { callbacks: { label: (ctx) => ' ' + money(ctx.parsed.y ?? ctx.parsed.x ?? ctx.parsed, currency) } };

  // 1. Category doughnut
  charts.push(new Chart(byId('categoryChart'), {
    type: 'doughnut',
    data: {
      labels: Object.keys(a.byCategory),
      datasets: [{
        data: Object.values(a.byCategory).map(round2),
        backgroundColor: COLORS,
        borderWidth: 2,
        borderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + money(ctx.parsed, currency) } }
      }
    }
  }));

  // 2. Monthly trend (last bar = this month, drawn darker)
  charts.push(new Chart(byId('trendChart'), {
    type: 'bar',
    data: {
      labels: a.months,
      datasets: [{
        data: a.history,
        backgroundColor: a.history.map((_, i) => (i === a.history.length - 1 ? '#4a762a' : '#b9d3a0')),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: tooltipMoney },
      scales: {
        y: { beginAtZero: true, grid: { color: '#e9f2e0' } },
        x: { grid: { display: false } }
      }
    }
  }));

  // 3. Top subscriptions (horizontal bars)
  charts.push(new Chart(byId('topChart'), {
    type: 'bar',
    data: {
      labels: a.ranked.map((r) => r.name),
      datasets: [{
        data: a.ranked.map((r) => r.cost),
        backgroundColor: '#4a762a',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: tooltipMoney },
      scales: {
        x: { beginAtZero: true, grid: { color: '#e9f2e0' } },
        y: { grid: { display: false } }
      }
    }
  }));
}

function render() {
  const currency = byId('currencySelect').value;
  const a = analyse(currency);
  drawStatCards(currency, a);
  drawLimit(currency, a);
  drawCharts(currency, a);
}

// ---------- Start ----------

const used = [...new Set(SAMPLE_SUBS.map((s) => s.currency))].sort();
byId('currencySelect').innerHTML = used.map((c) => '<option>' + c + '</option>').join('');
byId('currencySelect').value = used.includes('INR') ? 'INR' : used[0];
byId('currencySelect').addEventListener('change', render);
render();