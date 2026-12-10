// Admin dashboard: summary numbers, registrations chart, newest users.
// All figures are calculated from the users list in admin-data.js.

function monthKey(dateText) {
  return dateText.slice(0, 7); // '2026-12'
}

// ---------- Summary cards ----------

function renderStats() {
  const thisMonth = monthKey(addDays(0));

  const cards = [
    { label: 'Total users',          value: users.length, icon: 'bi-people' },
    { label: 'New this month',       value: users.filter((u) => monthKey(u.joined) === thisMonth).length, icon: 'bi-person-plus' },
    { label: 'Active in last 7 days', value: users.filter((u) => u.lastLogin && daysAgo(u.lastLogin) <= 7).length, icon: 'bi-activity' },
    { label: 'Subscriptions tracked', value: users.reduce((sum, u) => sum + u.subscriptions, 0), icon: 'bi-collection' }
  ];

  byId('adminStats').innerHTML = cards.map((c) => `
    <div class="col-sm-6 col-xl-3">
      <div class="stat-card">
        <div class="stat-icon"><i class="bi ${c.icon}"></i></div>
        <div>
          <div class="stat-label">${c.label}</div>
          <div class="stat-value">${c.value}</div>
        </div>
      </div>
    </div>`).join('');
}

// ---------- Registrations chart ----------

function renderChart() {
  const labels = [];
  const counts = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    labels.push(d.toLocaleString('en-US', { month: 'short' }));
    counts.push(users.filter((u) => monthKey(u.joined) === key).length);
  }

  new Chart(byId('signupChart'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: counts,
        backgroundColor: counts.map((_, i) => (i === counts.length - 1 ? '#4a762a' : '#b9d3a0')),
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (ctx) => ' ' + ctx.parsed.y + ' new user' + (ctx.parsed.y === 1 ? '' : 's') } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e9f2e0' } },
        x: { grid: { display: false } }
      }
    }
  });
}

// ---------- Newest users ----------

function renderNewest() {
  const newest = [...users].sort((a, b) => parseDate(b.joined) - parseDate(a.joined)).slice(0, 5);

  byId('newestUsers').innerHTML = newest.map((u) => `
    <div class="usage-row">
      <div class="user-cell">
        <span class="mini-avatar">${escapeHtml(initialsOf(u.name))}</span>
        <div>
          <div class="row-title">${escapeHtml(u.name)}</div>
          <div class="row-sub">${escapeHtml(u.email)}</div>
        </div>
      </div>
      <span class="row-sub text-nowrap">${agoText(daysAgo(u.joined))}</span>
    </div>`).join('');
}

renderStats();
renderChart();
renderNewest();