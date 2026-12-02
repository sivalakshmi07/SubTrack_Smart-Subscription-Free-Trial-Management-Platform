// Cancellation guide page: searchable list of services with cancel steps.
// The guides are static content. They could later be stored in the database.

const byId = (id) => document.getElementById(id);

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- Guide content ----------

const GUIDES = [
  {
    name: 'Netflix', category: 'Entertainment', site: 'https://www.netflix.com',
    steps: [
      'Sign in to Netflix on a web browser.',
      'Open your profile menu and choose Account.',
      'Under Membership, select Cancel Membership.',
      'Confirm the cancellation.'
    ],
    note: 'You can usually keep watching until the end of your billing period. If you pay through a partner or an app store, cancel there instead.'
  },
  {
    name: 'Spotify', category: 'Music', site: 'https://www.spotify.com',
    steps: [
      'Sign in to your Spotify account on the website.',
      'Open Account, then Manage your plan.',
      'Choose the option to cancel Premium.',
      'Follow the prompts and confirm.'
    ],
    note: 'Your account switches to the free version at the end of the billing period. If you pay through Apple or Google, cancel there.'
  },
  {
    name: 'YouTube Premium', category: 'Entertainment', site: 'https://www.youtube.com',
    steps: [
      'Sign in to YouTube and click your profile picture.',
      'Choose Purchases and memberships.',
      'Select Manage membership next to YouTube Premium.',
      'Choose Deactivate and follow the prompts.'
    ],
    note: 'Premium benefits continue until the current billing period ends.'
  },
  {
    name: 'Google One', category: 'Cloud Storage', site: 'https://one.google.com',
    steps: [
      'Open one.google.com and sign in.',
      'Go to Settings.',
      'Select Cancel membership.',
      'Confirm the cancellation.'
    ],
    note: 'Your storage returns to the free amount. If you are using more than that, you may not be able to add new files or emails.'
  },
  {
    name: 'Dropbox', category: 'Cloud Storage', site: 'https://www.dropbox.com',
    steps: [
      'Sign in to Dropbox on the website.',
      'Click your profile picture, then Settings.',
      'Open the Plan tab.',
      'Select Cancel plan and follow the prompts.'
    ],
    note: 'Your account moves to the free Basic plan. Download or remove files first if you are over its storage limit.'
  },
  {
    name: 'Canva', category: 'Software/Productivity', site: 'https://www.canva.com',
    steps: [
      'Sign in to Canva and open Account settings.',
      'Go to Billing & plans.',
      'Select Cancel plan.',
      'Follow the prompts to confirm.'
    ],
    note: 'Pro features usually stay available until the end of the paid period.'
  },
  {
    name: 'Coursera', category: 'Education', site: 'https://www.coursera.org',
    steps: [
      'Sign in to Coursera and open your Account settings.',
      'Find the Subscriptions section.',
      'Choose the subscription you want to stop and select Cancel.',
      'Confirm the cancellation.'
    ],
    note: 'Check the refund and trial terms on Coursera before cancelling a recent payment.'
  },
  {
    name: 'Notion', category: 'Software/Productivity', site: 'https://www.notion.so',
    steps: [
      'Open Notion and go to Settings.',
      'Select Plans (or Billing).',
      'Choose Change plan.',
      'Downgrade to the Free plan.'
    ],
    note: 'If you are on a free trial, use the same page to end the trial before the first charge.'
  },
  {
    name: 'Duolingo', category: 'Education', site: 'https://www.duolingo.com',
    steps: [
      'Open Duolingo and go to Settings.',
      'Select Super (or Manage subscription).',
      'Choose Cancel subscription.',
      'Follow the prompts to confirm.'
    ],
    note: 'If you subscribed in the mobile app, cancel through the Apple App Store or Google Play instead.'
  },
  {
    name: 'Amazon Prime', category: 'Entertainment', site: 'https://www.amazon.in',
    steps: [
      'Sign in to Amazon and open Account & Lists.',
      'Select Prime Membership.',
      'Choose Manage Membership.',
      'Select End Membership and confirm.'
    ],
    note: 'You may be offered a refund or the choice to keep benefits until the end of the paid period.'
  }
];

// Services this user has (sample data, will come from the backend later: GET /api/subscriptions)
const USER_SERVICES = [
  { name: 'Netflix',        category: 'Entertainment' },
  { name: 'Spotify',        category: 'Music' },
  { name: 'Google One',     category: 'Cloud Storage' },
  { name: 'Dropbox Plus',   category: 'Cloud Storage' },
  { name: 'Canva Pro',      category: 'Software/Productivity' },
  { name: 'Coursera Plus',  category: 'Education' },
  { name: 'Notion Plus',    category: 'Software/Productivity' },
  { name: 'Duolingo Super', category: 'Education' },
  { name: 'YouTube Premium',category: 'Entertainment' },
  { name: 'Zee5',           category: 'Entertainment' }   // no written guide, so it gets the general steps
];

// Steps that work for almost any service
const GENERIC_STEPS = [
  'Sign in to the service on its website or app.',
  'Open Account, Settings or Profile.',
  'Look for Subscription, Billing, Membership or Plan.',
  'Choose Cancel, Turn off auto-renew or Manage plan, and follow the prompts.',
  'Save the confirmation email or take a screenshot.'
];

// Does this user service match a written guide? (for example "Dropbox Plus" matches "Dropbox")
function findGuide(userName) {
  return GUIDES.find((g) => userName.toLowerCase().includes(g.name.toLowerCase()));
}

// All entries: the written guides, plus a general card for every service without one
function buildEntries() {
  const entries = GUIDES.map((g) => ({
    ...g,
    mine: USER_SERVICES.some((s) => s.name.toLowerCase().includes(g.name.toLowerCase()))
  }));

  USER_SERVICES.forEach((s) => {
    if (findGuide(s.name)) return;
    entries.push({
      name: s.name,
      category: s.category,
      mine: true,
      generic: true,
      steps: GENERIC_STEPS,
      note: 'We do not have a specific guide for ' + s.name + ' yet. These steps work for most services.',
      searchUrl: 'https://www.google.com/search?q=' + encodeURIComponent('how to cancel ' + s.name + ' subscription')
    });
  });
  return entries;
}

const ENTRIES = buildEntries();

// ---------- Draw the list ----------

function getVisible(text) {
  const query = text.trim().toLowerCase();
  return ENTRIES
    .filter((g) => query === '' || g.name.toLowerCase().includes(query) || g.category.toLowerCase().includes(query))
    .sort((a, b) => (b.mine - a.mine) || a.name.localeCompare(b.name)); // yours first, then A-Z
}

function render(openName) {
  const list = getVisible(byId('guideSearch').value);

  byId('guideList').innerHTML = list.map((g, i) => {
    const id = 'guide' + i;
    const open = g.name === openName;
    const button = g.generic
      ? `<a href="${g.searchUrl}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary">
           Search how to cancel ${escapeHtml(g.name)} <i class="bi bi-box-arrow-up-right ms-1"></i>
         </a>`
      : `<a href="${g.site}" target="_blank" rel="noopener" class="btn btn-sm btn-outline-primary">
           Open ${escapeHtml(g.name)} <i class="bi bi-box-arrow-up-right ms-1"></i>
         </a>`;

    return `
      <div class="accordion-item">
        <h2 class="accordion-header">
          <button class="accordion-button ${open ? '' : 'collapsed'}" type="button"
                  data-bs-toggle="collapse" data-bs-target="#${id}" aria-expanded="${open}" aria-controls="${id}">
            <span class="fw-semibold">${escapeHtml(g.name)}</span>
            <span class="row-sub ms-2">${escapeHtml(g.category)}</span>
            ${g.mine ? '<span class="you-badge ms-2">You have this</span>' : ''}
            ${g.generic ? '<span class="general-badge ms-2">General steps</span>' : ''}
          </button>
        </h2>
        <div id="${id}" class="accordion-collapse collapse ${open ? 'show' : ''}" data-bs-parent="#guideList">
          <div class="accordion-body">
            <ol class="guide-steps">
              ${g.steps.map((s) => '<li>' + escapeHtml(s) + '</li>').join('')}
            </ol>
            <p class="form-hint">${escapeHtml(g.note)}</p>
            ${button}
          </div>
        </div>
      </div>`;
  }).join('');

  byId('guideEmpty').classList.toggle('d-none', list.length > 0);
  byId('guideCount').textContent = list.length + ' of ' + ENTRIES.length + ' guides';
}

byId('guideSearch').addEventListener('input', () => render(null));

// A link like /cancel-guide.html?service=Spotify opens that guide straight away
const wanted = new URLSearchParams(window.location.search).get('service');
const match = ENTRIES.find((g) => wanted && g.name.toLowerCase() === wanted.toLowerCase());
render(match ? match.name : null);