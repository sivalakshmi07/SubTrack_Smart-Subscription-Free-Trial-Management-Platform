// Add subscription form: shows/hides fields, checks the input, and builds the
// subscription object. Saving to the database comes later (backend phase).

const byId = (id) => document.getElementById(id);

const form = byId('subscriptionForm');
const formMessage = byId('formMessage');

// ---------- Date helpers ----------

// Turn '2026-12-03' (from a date input) into a Date at local midnight
function parseDate(text) {
  if (!text) return null;
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Add months, keeping the day of month (31 Jan + 1 month = 28 Feb, as in SRS 7.6)
function addMonthsClamped(date, months) {
  const day = date.getDate();
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

function addDaysTo(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// The first charge date that is after today, counted from the start date
function calculateNextRenewal(start, cycle, customDays) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const stepMonths = { Monthly: 1, Quarterly: 3, Yearly: 12 };

  let count = 0;
  let date = new Date(start);
  while (date <= today && count < 1200) {
    count++;
    date = cycle === 'Custom'
      ? addDaysTo(start, customDays * count)
      : addMonthsClamped(start, stepMonths[cycle] * count);
  }
  return date;
}

function formatLong(date) {
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- Currency symbol ----------

function currencySymbol(code) {
  const parts = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: code,
    currencyDisplay: 'narrowSymbol'
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency').value;
}

byId('currency').addEventListener('change', () => {
  byId('currencySymbol').textContent = currencySymbol(byId('currency').value);
});

// ---------- Show or hide parts of the form ----------

function updateCycleFields() {
  const isCustom = byId('billingCycle').value === 'Custom';
  byId('customDaysBox').classList.toggle('d-none', !isCustom);
  updateRenewalHint();
}

function updateTrialFields() {
  const isTrial = byId('isFreeTrial').checked;
  byId('trialBox').classList.toggle('d-none', !isTrial);
  byId('datesBox').classList.toggle('d-none', isTrial);
  byId('amountLabel').textContent = isTrial ? 'Price after the trial ends' : 'Amount';
  updateRenewalHint();
}

// Shows the date that will be used if the user leaves "next renewal" empty
function updateRenewalHint() {
  const hint = byId('renewalHint');
  const start = parseDate(byId('startDate').value);
  const cycle = byId('billingCycle').value;
  const customDays = Number(byId('customBillingDays').value);

  const needsDays = cycle === 'Custom' && !(customDays >= 1);
  if (byId('isFreeTrial').checked || !start || needsDays || byId('nextRenewalDate').value) {
    hint.textContent = '';
    return;
  }
  hint.textContent = 'If left empty, it will be set to ' + formatLong(calculateNextRenewal(start, cycle, customDays)) + '.';
}

byId('billingCycle').addEventListener('change', updateCycleFields);
byId('isFreeTrial').addEventListener('change', updateTrialFields);
['startDate', 'nextRenewalDate', 'customBillingDays'].forEach((id) => {
  byId(id).addEventListener('input', updateRenewalHint);
});

// ---------- Validation ----------

function setError(id, message) {
  byId(id + 'Error').textContent = message;
  byId(id).classList.toggle('is-invalid', message !== '');
}

function clearErrors() {
  ['serviceName', 'category', 'amount', 'customBillingDays', 'startDate',
   'nextRenewalDate', 'trialStartDate', 'trialEndDate'].forEach((id) => setError(id, ''));
}

// Returns true when everything is fine
function validate() {
  clearErrors();
  let ok = true;
  const fail = (id, message) => { setError(id, message); ok = false; };

  const isTrial = byId('isFreeTrial').checked;

  if (byId('serviceName').value.trim().length < 2) fail('serviceName', 'Enter the service name.');
  if (byId('category').value === '') fail('category', 'Choose a category.');
  if (!(Number(byId('amount').value) > 0)) fail('amount', 'Enter an amount greater than 0.');

  if (byId('billingCycle').value === 'Custom') {
    const days = Number(byId('customBillingDays').value);
    if (!Number.isInteger(days) || days < 1) fail('customBillingDays', 'Enter a whole number of days, 1 or more.');
  }

  if (isTrial) {
    const trialStart = parseDate(byId('trialStartDate').value);
    const trialEnd = parseDate(byId('trialEndDate').value);
    if (!trialStart) fail('trialStartDate', 'Choose the trial start date.');
    if (!trialEnd) fail('trialEndDate', 'Choose the trial end date.');
    if (trialStart && trialEnd && trialEnd < trialStart) {
      fail('trialEndDate', 'The end date must be on or after the start date.');
    }
  } else {
    const start = parseDate(byId('startDate').value);
    const renewal = parseDate(byId('nextRenewalDate').value);
    if (!start) fail('startDate', 'Choose the start date.');
    if (start && renewal && renewal < start) {
      fail('nextRenewalDate', 'The renewal date cannot be before the start date.');
    }
  }
  return ok;
}

// ---------- Submit ----------

form.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!validate()) {
    formMessage.className = 'alert d-none';
    return;
  }

  const isTrial = byId('isFreeTrial').checked;
  const cycle = byId('billingCycle').value;
  const customDays = cycle === 'Custom' ? Number(byId('customBillingDays').value) : null;

  // For a trial: start date = trial start, first charge = trial end
  const startDate = isTrial ? byId('trialStartDate').value : byId('startDate').value;
  let nextRenewalDate = isTrial ? byId('trialEndDate').value : byId('nextRenewalDate').value;
  if (!nextRenewalDate) {
    const next = calculateNextRenewal(parseDate(startDate), cycle, customDays);
    nextRenewalDate = next.getFullYear() + '-' +
      String(next.getMonth() + 1).padStart(2, '0') + '-' +
      String(next.getDate()).padStart(2, '0');
  }

  // This object has the same fields as the Subscriptions collection (SRS section 6.2)
  const subscription = {
    serviceName: byId('serviceName').value.trim(),
    category: byId('category').value,
    amount: Number(byId('amount').value),
    currency: byId('currency').value,
    billingCycle: cycle,
    customBillingDays: customDays,
    startDate: startDate,
    nextRenewalDate: nextRenewalDate,
    status: byId('status').value,
    isFreeTrial: isTrial,
    trialStartDate: isTrial ? byId('trialStartDate').value : null,
    trialEndDate: isTrial ? byId('trialEndDate').value : null
  };

  console.log('Subscription ready to save:', subscription);

  // Backend will be connected here later (POST /api/subscriptions)
  formMessage.className = 'alert alert-success';
  formMessage.textContent = 'Looks good! "' + subscription.serviceName + '" is ready to save. (Backend will be connected later.)';
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------- On page load ----------

// "Add free trial" button on the dashboard opens this page with ?trial=1
if (new URLSearchParams(window.location.search).get('trial') === '1') {
  byId('isFreeTrial').checked = true;
  document.querySelector('.page-title').textContent = 'Add free trial';
  document.title = 'Add free trial – SubTrack';
}
updateCycleFields();
updateTrialFields();