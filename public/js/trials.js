// Free trials page: countdown cards, convert to paid, cancel trial.
// SAMPLE_TRIALS will be replaced by data from the backend later
// (GET /api/subscriptions?isFreeTrial=true).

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

function formatLong(text) {
  return parseDate(text).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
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

const URGENT_DAYS = 3; // SRS default: a trial is "ending soon" at 3 days or less

// ---------- Sample data ----------

let trials = [
  { id: 1, serviceName: 'Notion Plus',   category: 'Software/Productivity', amount: 8,   currency: 'USD', billingCycle: 'Monthly', trialStartDate: addDays(-11), trialEndDate: addDays(3),  status: 'Active' },
  { id: 2, serviceName: 'Duolingo Super',category: 'Education',             amount: 749, currency: 'INR', billingCycle: 'Monthly', trialStartDate: addDays(-3),  trialEndDate: addDays(11), status: 'Active' },
  { id: 3, serviceName: 'YouTube Premium',category: 'Entertainment',        amount: 129, currency: 'INR', billingCycle: 'Monthly', trialStartDate: addDays(-20), trialEndDate: addDays(1),  status: 'Active' },
  { id: 4, serviceName: 'Adobe Express', category: 'Software/Productivity', amount: 599, currency: 'INR', billingCycle: 'Monthly', trialStartDate: addDays(-30), trialEndDate: addDays(-5), status: 'Cancelled' }
];

// ---------- Draw the cards ----------

const byId = (id) => document.getElementById(id);

function countdownText(days) {
  if (days < 0) return 'Ended';
  if (days === 0) return 'Ends today';
  if (days === 1) return '1 day left';
  return days + ' days left';
}

function progressPercent(trial) {
  const total = Math.max(1, (parseDate(trial.trialEndDate) - parseDate(trial.trialStartDate)) / 86400000);
  const used = (new Date().setHours(0, 0, 0, 0) - parseDate(trial.trialStartDate)) / 86400000;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

function activeCard(trial) {
  const days = daysUntil(trial.trialEndDate);
  const level = days <= URGENT_DAYS ? 'urgent' : days <= 7 ? 'soon' : 'ok';

  return `
    <div class="col-md-6 col-xl-4">
      <div class="trial-card trial-${level}">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <div class="row-title">${escapeHtml(trial.serviceName)}</div>
            <div class="row-sub">${escapeHtml(trial.category)}</div>
          </div>
          <span class="days-badge days-${level}">${countdownText(days)}</span>
        </div>

        <div class="trial-charge">
          After the trial: <strong>${money(trial.amount, trial.currency)}</strong> / ${trial.billingCycle.toLowerCase().replace('ly', '')}
        </div>

        <div class="progress trial-progress" role="progressbar" aria-label="Trial progress" aria-valuenow="${progressPercent(trial)}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-bar" style="width: ${progressPercent(trial)}%"></div>
        </div>
        <div class="trial-dates">
          <span>${formatLong(trial.trialStartDate)}</span>
          <span>${formatLong(trial.trialEndDate)}</span>
        </div>

        <div class="d-flex flex-wrap gap-2 mt-3">
          <button type="button" class="btn btn-primary btn-sm" data-action="convert" data-id="${trial.id}">
            <i class="bi bi-arrow-repeat me-1"></i> Convert to paid
          </button>
          <button type="button" class="btn btn-outline-danger btn-sm" data-action="cancel" data-id="${trial.id}">
            <i class="bi bi-x-circle me-1"></i> Cancel trial
          </button>
        </div>
      </div>
    </div>`;
}

function pastCard(trial) {
  return `
    <div class="col-md-6 col-xl-4">
      <div class="trial-card trial-past">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <div class="row-title">${escapeHtml(trial.serviceName)}</div>
            <div class="row-sub">${escapeHtml(trial.category)}</div>
          </div>
          <span class="status-pill status-cancelled">${trial.status === 'Cancelled' ? 'Cancelled' : 'Ended'}</span>
        </div>
        <div class="trial-charge">
          Trial ${formatLong(trial.trialStartDate)} to ${formatLong(trial.trialEndDate)}
        </div>
      </div>
    </div>`;
}

function render() {
  const active = trials
    .filter((t) => t.status === 'Active' && daysUntil(t.trialEndDate) >= 0)
    .sort((a, b) => parseDate(a.trialEndDate) - parseDate(b.trialEndDate));
  const past = trials.filter((t) => !active.includes(t));

  byId('activeTrials').innerHTML = active.map(activeCard).join('');
  byId('noActive').classList.toggle('d-none', active.length > 0);

  byId('pastTrials').innerHTML = past.map(pastCard).join('');
  byId('pastHeading').classList.toggle('d-none', past.length === 0);

  // Summary line: how many, how many ending soon, and the charges that will follow
  const ending = active.filter((t) => daysUntil(t.trialEndDate) <= URGENT_DAYS).length;
  const charges = {};
  active.forEach((t) => { charges[t.currency] = (charges[t.currency] || 0) + t.amount; });
  const chargeText = Object.keys(charges).map((c) => money(round2(charges[c]), c)).join(' + ');

  byId('trialSummary').innerHTML = active.length === 0
    ? 'No active trials'
    : '<strong>' + active.length + '</strong> active trial' + (active.length > 1 ? 's' : '') +
      ' · <strong>' + ending + '</strong> ending within ' + URGENT_DAYS + ' days' +
      ' · First charges if kept: <strong>' + chargeText + '</strong>';
}

// ---------- Convert / Cancel ----------

const confirmModal = new bootstrap.Modal(byId('confirmModal'));
let pending = null; // { action, id }

byId('activeTrials').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  pending = { action: button.dataset.action, id: Number(button.dataset.id) };
  const trial = trials.find((t) => t.id === pending.id);

  if (pending.action === 'convert') {
    byId('confirmTitle').textContent = 'Convert to a paid subscription?';
    byId('confirmText').textContent = trial.serviceName + ' will move to My subscriptions and be charged ' +
      money(trial.amount, trial.currency) + ' from ' + formatLong(trial.trialEndDate) + '.';
  } else {
    byId('confirmTitle').textContent = 'Cancel this trial?';
    byId('confirmText').textContent = 'Mark ' + trial.serviceName + ' as cancelled so you are not charged. ' +
      'Remember to also cancel it on the service\'s own website.';
  }
  confirmModal.show();
});

byId('confirmBtn').addEventListener('click', () => {
  const trial = trials.find((t) => t.id === pending.id);
  let message;

  // Backend will be connected here later (PUT /api/subscriptions/:id)
  if (pending.action === 'convert') {
    trials = trials.filter((t) => t.id !== pending.id);
    message = trial.serviceName + ' is now a paid subscription.';
  } else {
    trial.status = 'Cancelled';
    message = trial.serviceName + ' trial was cancelled.';
  }

  confirmModal.hide();
  byId('actionMessage').textContent = message;
  byId('actionMessage').classList.remove('d-none');
  render();
});

render();