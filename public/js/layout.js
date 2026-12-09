// Shared layout: draws the sidebar and top bar on every logged-in page.
// To add or rename a menu item later, change NAV_ITEMS only.

const NAV_ITEMS = [
  { key: 'dashboard',     label: 'Dashboard',          href: '/dashboard.html',         icon: 'bi-speedometer2' },
  { key: 'subscriptions', label: 'Subscriptions',      href: '/subscriptions.html',     icon: 'bi-list-ul' },
  { key: 'add',           label: 'Add subscription',   href: '/subscription-form.html', icon: 'bi-plus-circle' },
  { key: 'trials',        label: 'Free trials',        href: '/trials.html',            icon: 'bi-hourglass-split' },
  { key: 'notifications', label: 'Notifications',      href: '/notifications.html',     icon: 'bi-bell' },
  { key: 'analytics',     label: 'Analytics',          href: '/analytics.html',         icon: 'bi-pie-chart' },
  { key: 'usage',         label: 'Usage tracking',     href: '/usage.html',             icon: 'bi-eye' },
  { key: 'insights',      label: 'Smart insights',     href: '/insights.html',          icon: 'bi-lightbulb' },
  { key: 'cancel',        label: 'Cancellation guide', href: '/cancel-guide.html',      icon: 'bi-question-circle' },
  { key: 'reports',       label: 'Reports',            href: '/reports.html',           icon: 'bi-file-earmark-text' },
  { key: 'profile',       label: 'Profile',            href: '/profile.html',           icon: 'bi-person' }
];

// Placeholder user. Later this will come from the backend (GET /api/auth/me).
const currentUser = { name: 'Siva', unread: 3 };

function getInitials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function buildSidebar(activeKey) {
  const links = NAV_ITEMS.map((item) => `
    <a class="side-link ${item.key === activeKey ? 'active' : ''}" href="${item.href}">
      <i class="bi ${item.icon}"></i><span>${item.label}</span>
    </a>`).join('');

  document.getElementById('sidebar').innerHTML = `
    <div class="sidebar-inner">
      <div class="sidebar-head">
        <a href="/" title="Go to home page"><img src="/images/logo-full.svg" alt="SubTrack" height="38"></a>
        <button type="button" class="btn-close d-lg-none" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Close menu"></button>
      </div>
      <nav class="side-nav">${links}</nav>
    </div>`;
}

function buildTopbar(title) {
  const badge = currentUser.unread > 0
    ? `<span class="bell-badge">${currentUser.unread}</span>`
    : '';

  document.getElementById('topbar').innerHTML = `
    <div class="topbar-left">
      <button type="button" class="menu-btn d-lg-none" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Open menu">
        <i class="bi bi-list"></i>
      </button>
      <h1 class="page-title">${title}</h1>
    </div>
    <div class="topbar-right">
      <a href="/notifications.html" class="bell-link" aria-label="Notifications">
        <i class="bi bi-bell"></i>${badge}
      </a>
      <div class="dropdown">
        <button class="user-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
          <span class="avatar">${getInitials(currentUser.name)}</span>
          <span class="d-none d-sm-inline">${currentUser.name}</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><a class="dropdown-item" href="/profile.html">Profile</a></li>
          <li><hr class="dropdown-divider"></li>
          <li><a class="dropdown-item" href="/login.html" id="logoutLink">Logout</a></li>
        </ul>
      </div>
    </div>`;
}

// Each page sets data-page and data-title on its <body>
const pageKey = document.body.dataset.page;
const pageTitle = document.body.dataset.title;
document.title = pageTitle + ' – SubTrack';
buildSidebar(pageKey);
buildTopbar(pageTitle);