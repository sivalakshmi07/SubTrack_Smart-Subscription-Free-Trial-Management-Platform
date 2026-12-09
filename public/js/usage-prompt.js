// Dashboard pop-up: every so often it asks "Have you used <service> in the last 7 days?"
// at the bottom right. The answer is saved with UsageStore and shows on Usage tracking.

(function () {
  // ---------- Settings ----------
  // These are short DEMO values so you can see it working quickly.
  // For real use, make them hours, for example 3 * 60 * 60 * 1000 for every 3 hours.
  const FIRST_DELAY_MS = 6000;           // first question, 6 seconds after the page opens
  const INTERVAL_MS = 40000;             // a new question every 40 seconds
  const COOLDOWN_MS = 3 * 60 * 1000;     // do not ask about the same service again within 3 minutes
  const THANKS_MS = 3500;                // how long the "thank you" message stays

  // Sample subscriptions (same ids as the Usage tracking page).
  // Later this list comes from the backend (GET /api/subscriptions).
  const SUBS = [
    { id: 1, name: 'Netflix' },
    { id: 2, name: 'Spotify' },
    { id: 3, name: 'Google One' },
    { id: 4, name: 'Dropbox Plus' },
    { id: 5, name: 'Canva Pro' },
    { id: 6, name: 'Coursera Plus' }
  ];

  // When was each service last asked about? (also remembers answers from before a refresh)
  const lastAsked = {};
  UsageStore.load().forEach((c) => {
    lastAsked[c.subId] = Math.max(lastAsked[c.subId] || 0, c.time || 0);
  });

  // ---------- The pop-up box ----------
  const popup = document.createElement('div');
  popup.className = 'usage-popup';
  popup.setAttribute('role', 'dialog');
  popup.setAttribute('aria-live', 'polite');
  document.body.appendChild(popup);

  let visible = false;
  let hideTimer = null;

  function hide() {
    popup.classList.remove('show');
    visible = false;
    clearTimeout(hideTimer);
  }

  function showQuestion(sub) {
    visible = true;
    clearTimeout(hideTimer);

    popup.innerHTML =
      '<button type="button" class="usage-popup-close" aria-label="Dismiss">&times;</button>' +
      '<div class="usage-popup-title"><i class="bi bi-question-circle"></i> Quick check</div>' +
      '<p class="usage-popup-text">Have you used <strong></strong> in the last 7 days?</p>' +
      '<div class="usage-popup-actions">' +
      '  <button type="button" class="btn btn-primary btn-sm" data-answer="yes">Yes</button>' +
      '  <button type="button" class="btn btn-outline-primary btn-sm" data-answer="no">No</button>' +
      '</div>';
    popup.querySelector('strong').textContent = sub.name;   // textContent keeps it safe
    popup.classList.add('show');

    popup.querySelector('.usage-popup-close').addEventListener('click', hide);

    popup.querySelectorAll('[data-answer]').forEach((button) => {
      button.addEventListener('click', () => answer(sub, button.dataset.answer));
    });
  }

  function answer(sub, choice) {
    // Backend will be connected here later (POST /api/usage)
    const check = UsageStore.add(sub.id, choice);
    lastAsked[sub.id] = check.time;

    popup.innerHTML =
      '<div class="usage-popup-title"><i class="bi bi-check-circle"></i> Thanks</div>' +
      '<p class="usage-popup-text"></p>' +
      '<a href="/usage.html" class="usage-popup-link">View in Usage tracking</a>';
    popup.querySelector('.usage-popup-text').textContent = choice === 'yes'
      ? 'Saved: you used ' + sub.name + '.'
      : 'Saved: you have not used ' + sub.name + ' in the last 7 days.';

    hideTimer = setTimeout(hide, THANKS_MS);
  }

  // ---------- Choosing what to ask ----------
  function pickService() {
    const now = Date.now();
    const options = SUBS.filter((s) => !lastAsked[s.id] || now - lastAsked[s.id] > COOLDOWN_MS);
    if (options.length === 0) return null;
    return options[Math.floor(Math.random() * options.length)];
  }

  function ask() {
    // Do not stack questions, and do not ask while the tab is in the background
    if (visible || document.hidden) return;
    const sub = pickService();
    if (!sub) return;
    lastAsked[sub.id] = Date.now();   // also counts when the user just closes it
    showQuestion(sub);
  }

  setTimeout(ask, FIRST_DELAY_MS);
  setInterval(ask, INTERVAL_MS);
})();