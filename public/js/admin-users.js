// Admin users page: search, sort, view details, delete.
// Backend will be connected later (GET /api/admin/users, DELETE /api/admin/users/:id).

const detailModal = new bootstrap.Modal(byId('detailModal'));
const deleteUserModal = new bootstrap.Modal(byId('deleteUserModal'));

let deleteUserId = null;  // user waiting for delete confirmation

function showMessage(text) {
  const box = byId('adminMessage');
  box.textContent = text;
  box.classList.remove('d-none');
  setTimeout(() => box.classList.add('d-none'), 4000);
}

function spendText(user) {
  const parts = Object.keys(user.spend).map((c) => money(user.spend[c], c));
  return parts.length ? parts.join(' + ') : '—';
}

// ---------- Search + sort ----------

function getVisible() {
  const text = byId('userSearch').value.trim().toLowerCase();
  const sort = byId('userSort').value;

  const list = users.filter((u) =>
    text === '' || u.name.toLowerCase().includes(text) || u.email.toLowerCase().includes(text)
  );

  list.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'subs') return b.subscriptions - a.subscriptions;
    return parseDate(b.joined) - parseDate(a.joined);
  });
  return list;
}

// ---------- Draw the table ----------

function render() {
  const list = getVisible();

  byId('userRows').innerHTML = list.map((u) => `
    <tr>
      <td>
        <div class="user-cell">
          <span class="mini-avatar">${escapeHtml(initialsOf(u.name))}</span>
          <div>
            <div class="row-title">${escapeHtml(u.name)}</div>
            <div class="row-sub">${escapeHtml(u.email)}</div>
          </div>
        </div>
      </td>
      <td>${formatLong(u.joined)}<div class="row-sub">${agoText(daysAgo(u.joined))}</div></td>
      <td>${u.lastLogin ? agoText(daysAgo(u.lastLogin)) : '<span class="text-muted">Never</span>'}</td>
      <td>${u.subscriptions}<div class="row-sub">${u.trials} free trial${u.trials === 1 ? '' : 's'}</div></td>
      <td class="text-end text-nowrap">
        <button type="button" class="icon-btn" data-view="${u.id}" title="View details" aria-label="View ${escapeHtml(u.name)}">
          <i class="bi bi-eye"></i>
        </button>
        <button type="button" class="icon-btn icon-btn-danger" data-delete="${u.id}" title="Delete user" aria-label="Delete ${escapeHtml(u.name)}">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>`).join('');

  byId('noUsers').classList.toggle('d-none', list.length > 0);
  byId('userCount').innerHTML = 'Showing <strong>' + list.length + '</strong> of ' + users.length + ' registered users';
}

// ---------- Details pop-up ----------

function openDetails(user) {
  byId('detailAvatar').textContent = initialsOf(user.name);
  byId('detailName').textContent = user.name;
  byId('detailEmail').textContent = user.email;

  byId('detailList').innerHTML = `
    <dt>Joined</dt><dd>${formatLong(user.joined)} (${agoText(daysAgo(user.joined)).toLowerCase()})</dd>
    <dt>Last login</dt><dd>${user.lastLogin ? formatLong(user.lastLogin) : 'Never'}</dd>
    <dt>Subscriptions</dt><dd>${user.subscriptions}</dd>
    <dt>Free trials</dt><dd>${user.trials}</dd>
    <dt>Monthly spend</dt><dd>${spendText(user)}</dd>`;

  detailModal.show();
}

// ---------- Events (event delegation) ----------

byId('userRows').addEventListener('click', (event) => {
  const view = event.target.closest('[data-view]');
  const del = event.target.closest('[data-delete]');

  if (view) {
    openDetails(users.find((u) => u.id === Number(view.dataset.view)));
  }
  if (del) {
    const user = users.find((u) => u.id === Number(del.dataset.delete));
    deleteUserId = user.id;
    byId('deleteUserText').textContent = 'This removes ' + user.name + ' (' + user.email +
      ') and all of their data. This cannot be undone.';
    deleteUserModal.show();
  }
});

byId('confirmDeleteUser').addEventListener('click', () => {
  // Backend will be connected here later (DELETE /api/admin/users/:id)
  const user = users.find((u) => u.id === deleteUserId);
  users = users.filter((u) => u.id !== deleteUserId);
  deleteUserModal.hide();
  showMessage(user.name + ' was deleted.');
  render();
});

['userSearch', 'userSort'].forEach((id) => {
  byId(id).addEventListener('input', render);
});

render();
// ---------- CSV download ----------

// A text cell: wrapped in quotes, and a leading = + - @ is neutralised so Excel cannot run it as a formula
function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

byId('downloadUsers').addEventListener('click', () => {
  // Backend will be connected here later (GET /api/admin/users/export, admin only)
  const list = getVisible();   // the users currently shown (search and sort applied)
  if (list.length === 0) {
    showMessage('There are no users to download.');
    return;
  }

  // One spending column for each currency that appears
  const currencies = [...new Set(list.flatMap((u) => Object.keys(u.spend)))].sort();
  const header = ['Name', 'Email', 'Joined', 'Last login', 'Subscriptions', 'Free trials']
    .concat(currencies.map((c) => 'Monthly spend (' + c + ')'));

  const lines = [header.join(',')];
  list.forEach((u) => {
    const row = [csvCell(u.name), csvCell(u.email), u.joined, u.lastLogin || '', u.subscriptions, u.trials]
      .concat(currencies.map((c) => (u.spend[c] !== undefined ? u.spend[c].toFixed(2) : '')));
    lines.push(row.join(','));
  });

  // The BOM at the start helps Excel read the file correctly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'subtrack-users-' + addDays(0) + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showMessage('Downloaded ' + list.length + ' user' + (list.length === 1 ? '' : 's') + '.');
}); 