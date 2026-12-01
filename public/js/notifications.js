// Notifications page: filter, mark as read, delete.
// SAMPLE_NOTIFS will be replaced by data from the backend later (GET /api/reminders).

const byId = (id) => document.getElementById(id);

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// "minutesAgo" -> readable text
function timeAgo(minutes) {
  if (minutes < 60) return minutes <= 1 ? 'Just now' : minutes + ' min ago';
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago');
  const days = Math.floor(hours / 24);
  return days + (days === 1 ? ' day ago' : ' days ago');
}

// Icon and colour for each reminder type (SRS reminder types)
const TYPE_INFO = {
  Renewal:  { icon: 'bi-arrow-repeat',  css: 'type-renewal' },
  Trial:    { icon: 'bi-hourglass-split', css: 'type-trial' },
  Spending: { icon: 'bi-wallet2',       css: 'type-spending' },
  Unused:   { icon: 'bi-eye-slash',     css: 'type-unused' }
};

// ---------- Sample data (3 unread, to match the bell badge) ----------

let notifications = [
  { id: 1, type: 'Renewal',  title: 'Netflix renews in 3 days',            text: '₹649.00 will be charged. Cancel before then if you no longer need it.', minutesAgo: 20,   isRead: false },
  { id: 2, type: 'Spending', title: 'Spending limit almost reached',       text: 'Your monthly INR cost is at 82% of your ₹2,000 limit.',                 minutesAgo: 300,  isRead: false },
  { id: 3, type: 'Unused',   title: 'Spotify has not been used in 30 days', text: 'You may be paying for something you do not use. Review it in Smart insights.', minutesAgo: 1500, isRead: false },
  { id: 4, type: 'Trial',    title: 'Notion Plus trial ends in 3 days',    text: 'You will be charged $8.00 unless you cancel or convert it.',            minutesAgo: 3000, isRead: true },
  { id: 5, type: 'Renewal',  title: 'Canva Pro renews in 7 days',          text: '₹3,999.00 will be charged on renewal.',                                  minutesAgo: 8000, isRead: true },
  { id: 6, type: 'Renewal',  title: 'Dropbox Plus renewed',                text: '$11.99 was charged for another month.',                                  minutesAgo: 14000,isRead: true }
];

let currentFilter = 'all';

// ---------- Bell badge in the top bar ----------

function unreadCount() {
  return notifications.filter((n) => !n.isRead).length;
}

function updateBell() {
  const badge = document.querySelector('.bell-badge');
  if (!badge) return;
  badge.textContent = unreadCount();
  badge.classList.toggle('d-none', unreadCount() === 0);
}

// ---------- Draw the list ----------

function getVisible() {
  return notifications.filter((n) => {
    if (currentFilter === 'all') return true;
    if (currentFilter === 'unread') return !n.isRead;
    return n.type === currentFilter;
  });
}

function render() {
  const list = getVisible();

  byId('notifList').innerHTML = list.map((n) => {
    const info = TYPE_INFO[n.type];
    return `
      <div class="notif-item ${n.isRead ? '' : 'unread'}">
        <div class="notif-icon ${info.css}"><i class="bi ${info.icon}"></i></div>
        <div class="notif-body">
          <div class="notif-title">${escapeHtml(n.title)}</div>
          <div class="notif-text">${escapeHtml(n.text)}</div>
          <div class="notif-time">${timeAgo(n.minutesAgo)} · ${n.type}</div>
        </div>
        <div class="notif-actions text-nowrap">
          ${n.isRead ? '' : `
            <button type="button" class="icon-btn" data-read="${n.id}" title="Mark as read" aria-label="Mark as read">
              <i class="bi bi-check2"></i>
            </button>`}
          <button type="button" class="icon-btn icon-btn-danger" data-delete="${n.id}" title="Delete" aria-label="Delete notification">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </div>`;
  }).join('');

  byId('emptyNote').classList.toggle('d-none', list.length > 0);

  const unread = unreadCount();
  byId('notifSummary').innerHTML = unread === 0
    ? 'You are all caught up'
    : '<strong>' + unread + '</strong> unread notification' + (unread > 1 ? 's' : '');
  byId('markAllBtn').disabled = unread === 0;

  updateBell();
}

// ---------- Actions ----------

// One listener handles every button in the list (event delegation)
byId('notifList').addEventListener('click', (event) => {
  const readBtn = event.target.closest('[data-read]');
  const deleteBtn = event.target.closest('[data-delete]');

  // Backend will be connected here later (PUT / DELETE /api/reminders/:id)
  if (readBtn) {
    const item = notifications.find((n) => n.id === Number(readBtn.dataset.read));
    item.isRead = true;
    render();
  }
  if (deleteBtn) {
    notifications = notifications.filter((n) => n.id !== Number(deleteBtn.dataset.delete));
    render();
  }
});

byId('markAllBtn').addEventListener('click', () => {
  notifications.forEach((n) => { n.isRead = true; });
  render();
});

byId('filterTabs').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  currentFilter = button.dataset.filter;
  document.querySelectorAll('.filter-btn').forEach((b) => b.classList.toggle('active', b === button));
  render();
});

render();