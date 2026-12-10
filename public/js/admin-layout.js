// Admin layout: draws the admin sidebar and top bar.
// The page itself is protected by the small script in each admin page's <head>.
// NOTE: this is only a demo guard. The real protection will be on the server.

const ADMIN_NAV = [
  { key: 'admin-dashboard', label: 'Dashboard', href: '/admin-dashboard.html', icon: 'bi-speedometer2' },
  { key: 'admin-users',     label: 'Users',     href: '/admin-users.html',     icon: 'bi-people' }
];

function buildAdminSidebar(activeKey) {
  const links = ADMIN_NAV.map((item) => `
    <a class="side-link ${item.key === activeKey ? 'active' : ''}" href="${item.href}">
      <i class="bi ${item.icon}"></i><span>${item.label}</span>
    </a>`).join('');

  document.getElementById('sidebar').innerHTML = `
    <div class="sidebar-inner">
      <div class="sidebar-head">
        <div>
          <a href="/admin-dashboard.html"><img src="/images/logo-full.svg" alt="SubTrack" height="38"></a>
          <span class="admin-badge">ADMIN</span>
        </div>
        <button type="button" class="btn-close d-lg-none" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Close menu"></button>
      </div>
      <nav class="side-nav">${links}</nav>
    </div>`;
}

function buildAdminTopbar(title) {
  document.getElementById('topbar').innerHTML = `
    <div class="topbar-left">
      <button type="button" class="menu-btn d-lg-none" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-label="Open menu">
        <i class="bi bi-list"></i>
      </button>
      <h1 class="page-title">${title}</h1>
    </div>
    <div class="topbar-right">
      <div class="dropdown">
        <button class="user-btn dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
          <span class="avatar">A</span>
          <span class="d-none d-sm-inline">Admin</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><a class="dropdown-item" href="/login.html" id="adminLogout">Logout</a></li>
        </ul>
      </div>
    </div>`;

  // Logging out forgets the admin sign-in, then the link opens the login page
  document.getElementById('adminLogout').addEventListener('click', () => {
    sessionStorage.removeItem('subtrack_role');
  });
}

const adminPageKey = document.body.dataset.page;
const adminPageTitle = document.body.dataset.title;
document.title = adminPageTitle + ' – SubTrack Admin';
buildAdminSidebar(adminPageKey);
buildAdminTopbar(adminPageTitle);