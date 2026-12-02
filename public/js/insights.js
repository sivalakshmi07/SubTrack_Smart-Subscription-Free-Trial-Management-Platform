// Smart insights page: builds suggestions from subscriptions, trials and usage.
// The sample data will be replaced by backend data later (GET /api/insights).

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

function monthlyEquivalent(sub) {
  if (sub.billingCycle === 'Monthly') return sub.amount;
  if (sub.billingCycle === 'Quarterly') return sub.amount / 3;
  if (sub.billingCycle === 'Yearly') return sub.amount / 12;
  return sub.amount / (sub.customBillingDays / 30);
}

// ---------- Rules (SRS defaults) ----------

const UNUSED_DAYS = 30;
const TRIAL_DAYS = 3;
const SPENDING_LIMIT = 2000;   // in INR
const WARN_PERCENT = 80;

// ---------- Sample data ----------

const SAMPLE_SUBS = [
  { serviceName: 'Netflix',       amount: 649,   currency: 'INR', billingCycle: 'Monthly', lastUsedDaysAgo: 1 },
  { serviceName: 'Spotify',       amount: 119,   currency: 'INR', billingCycle: 'Monthly', lastUsedDaysAgo: 35 },
  { serviceName: 'Google One',    amount: 130,   currency: 'INR', billingCycle: 'Monthly', lastUsedDaysAgo: 3 },
  { serviceName: 'Dropbox Plus',  amount: 11.99, currency: 'USD', billingCycle: 'Monthly', lastUsedDaysAgo: 40 },
  { serviceName: 'Canva Pro',     amount: 3999,  currency: 'INR', billingCycle: 'Yearly',  lastUsedDaysAgo: 6 },
  { serviceName: 'Coursera Plus', amount: 4800,  currency: 'INR', billingCycle: 'Yearly',  lastUsedDaysAgo: 2 }
];

const SAMPLE_TRIALS = [
  { serviceName: 'Notion Plus',    amount: 8,   currency: 'USD', daysLeft: 3 },
  { serviceName: 'YouTube Premium',amount: 129, currency: 'INR', daysLeft: 1 },
  { serviceName: 'Duolingo Super', amount: 749, currency: 'INR', daysLeft: 11 }
];

// ---------- Build the insights ----------

function buildInsights() {
  const list = [];

  // Rule 1: trials ending soon
  SAMPLE_TRIALS.filter((t) => t.daysLeft <= TRIAL_DAYS).forEach((t) => {
    const when = t.daysLeft === 0 ? 'today' : t.daysLeft === 1 ? 'tomorrow' : 'in ' + t.daysLeft + ' days';
    list.push({
      type: 'Trial',
      level: t.daysLeft <= 1 ? 'urgent' : 'warning',
      title: t.serviceName + ' trial ends ' + when,
      text: 'You will be charged ' + money(t.amount, t.currency) + ' unless you cancel or convert it.',
      actions: [
        { label: 'Manage trial', href: '/trials.html', primary: true },
        { label: 'How to cancel', href: '/cancel-guide.html' }
      ]
    });
  });

  // Rule 2: unused subscriptions
  SAMPLE_SUBS.filter((s) => s.lastUsedDaysAgo >= UNUSED_DAYS).forEach((s) => {
    const yearly = round2(monthlyEquivalent(s) * 12);
    list.push({
      type: 'Unused',
      level: 'warning',
      title: s.serviceName + ' has not been used for ' + s.lastUsedDaysAgo + ' days',
      text: 'You pay ' + money(round2(monthlyEquivalent(s)), s.currency) + ' a month. Cancelling saves ' +
            money(yearly, s.currency) + ' a year.',
      saving: { amount: yearly, currency: s.currency },
      actions: [
        { label: 'How to cancel', href: '/cancel-guide.html', primary: true },
        { label: 'Log usage', href: '/usage.html' }
      ]
    });
  });

  // Rule 3: spending limit (INR)
  const inr = round2(SAMPLE_SUBS.filter((s) => s.currency === 'INR')
    .reduce((sum, s) => sum + monthlyEquivalent(s), 0));
  const percent = Math.round((inr / SPENDING_LIMIT) * 100);
  if (percent >= WARN_PERCENT) {
    list.push({
      type: 'Spending',
      level: percent >= 100 ? 'urgent' : 'warning',
      title: percent >= 100 ? 'You are over your monthly spending limit' : 'You are close to your monthly spending limit',
      text: 'Your monthly INR cost is ' + money(inr, 'INR') + ', which is ' + percent + '% of your ' +
            money(SPENDING_LIMIT, 'INR') + ' limit.',
      actions: [
        { label: 'View analytics', href: '/analytics.html', primary: true },
        { label: 'See subscriptions', href: '/subscriptions.html' }
      ]
    });
  }

  // Most urgent first
  const order = { urgent: 0, warning: 1 };
  return list.sort((a, b) => order[a.level] - order[b.level]);
}

// ---------- Draw the page ----------

const TYPE_INFO = {
  Trial:    { icon: 'bi-hourglass-split', css: 'type-trial' },
  Unused:   { icon: 'bi-eye-slash',       css: 'type-unused' },
  Spending: { icon: 'bi-wallet2',         css: 'type-spending' }
};

let insights = buildInsights().map((item, i) => ({ ...item, id: i + 1 }));

function renderStats() {
  const urgent = insights.filter((i) => i.level === 'urgent').length;

  // Yearly savings from cancelling unused subscriptions, one total per currency
  const savings = {};
  insights.filter((i) => i.saving).forEach((i) => {
    savings[i.saving.currency] = (savings[i.saving.currency] || 0) + i.saving.amount;
  });
  const savingText = Object.keys(savings).map((c) => money(round2(savings[c]), c)).join(' + ') || '—';

  const cards = [
    { label: 'Suggestions',           value: insights.length,  icon: 'bi-lightbulb' },
    { label: 'Need attention now',    value: urgent,           icon: 'bi-exclamation-triangle' },
    { label: 'Possible yearly savings', value: savingText,     icon: 'bi-piggy-bank' }
  ];

  byId('insightStats').innerHTML = cards.map((c) => `
    <div class="col-md-4">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi ${c.icon}"></i></div>
        <div>
          <div class="stat-label">${c.label}</div>
          <div class="stat-value">${c.value}</div>
        </div>
      </div>
    </div>`).join('');
}

function renderList() {
  byId('insightList').innerHTML = insights.map((item) => {
    const info = TYPE_INFO[item.type];
    return `
      <div class="insight-card insight-${item.level}">
        <div class="notif-icon ${info.css}"><i class="bi ${info.icon}"></i></div>
        <div class="insight-body">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="notif-title">${escapeHtml(item.title)}</span>
            <span class="days-badge ${item.level === 'urgent' ? 'days-urgent' : 'days-soon'}">
              ${item.level === 'urgent' ? 'Urgent' : 'Suggestion'}
            </span>
          </div>
          <div class="notif-text">${escapeHtml(item.text)}</div>
          <div class="d-flex flex-wrap gap-2 mt-3">
            ${item.actions.map((a) => `
              <a href="${a.href}" class="btn btn-sm ${a.primary ? 'btn-primary' : 'btn-outline-primary'}">${a.label}</a>
            `).join('')}
          </div>
        </div>
        <button type="button" class="icon-btn" data-dismiss="${item.id}" title="Dismiss" aria-label="Dismiss suggestion">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>`;
  }).join('');

  byId('noInsights').classList.toggle('d-none', insights.length > 0);
}

function render() {
  renderStats();
  renderList();
}

// Dismiss a suggestion (event delegation)
byId('insightList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-dismiss]');
  if (!button) return;
  insights = insights.filter((i) => i.id !== Number(button.dataset.dismiss));
  render();
});

// Show the rule values
byId('ruleUnused').textContent = UNUSED_DAYS;
byId('ruleTrial').textContent = TRIAL_DAYS;
byId('ruleLimit').textContent = money(SPENDING_LIMIT, 'INR');

render();