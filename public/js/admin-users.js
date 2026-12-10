// Admin users page: search, filter, sort, view details, block / unblock, delete.
// Backend will be connected later (GET /api/admin/users, PUT /api/admin/users/:id/block,
// DELETE /api/admin/users/:id).

const detailModal = new bootstrap.Modal(byId('detailModal'));
const deleteUserModal = new bootstrap.Modal(byId('deleteUserModal'));

let openUserId = null;    // user shown in the details pop-up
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

function statusPill(status) {
  return '<span class="status-pill status-' + status.toLowerCase() + '">' + status + '</span>';
}

// ---------- Filter + sort ----------

function getVisible() {
  const text = byId('userSearch').value.trim().toLowerCase();
  const status = byId('statusFilter').value;
  const sort = byId('userSort').value;

  const list = users.filter((u) =>
    (text === '' || u.name.toLowerCase().includes(text) || u.email.toLowerCase().includes(text)) &&
    (status === '' || u.status === status)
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
      <td>${statusPill(u.status)}</td>
      <td class="text-end text-nowrap">
        <button type="button" class="icon-btn" data-view="${u.id}" title="View details" aria-label="View ${escapeHtml(u.name)}">
          <i class="bi bi-eye"></i>
        </button>
        <button type="button" class="icon-btn" data-block="${u.id}" title="${u.status === 'Active' ? 'Block user' : 'Unblock user'}" aria-label="${u.status === 'Active' ? 'Block' : 'Unblock'} ${escapeHtml(u.name)}">
          <i class="bi ${u.status === 'Active' ? 'bi-slash-circle' : 'bi-check-circle'}"></i>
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
  openUserId = user.id;
  byId('detailAvatar').textContent = initialsOf(user.name);
  byId('detailName').textContent = user.name;
  byId('detailEmail').textContent = user.email;

  byId('detailList').innerHTML = `
    <dt>Joined</dt><dd>${formatLong(user.joined)} (${agoText(daysAgo(user.joined)).toLowerCase()})</dd>
    <dt>Last login</dt><dd>${user.lastLogin ? formatLong(user.lastLogin) : 'Never'}</dd>
    <dt>Subscriptions</dt><dd>${user.subscriptions}</dd>
    <dt>Free trials</dt><dd>${user.trials}</dd>
    <dt>Monthly spend</dt><dd>${spendText(user)}</dd>
    <dt>Status</dt><dd>${statusPill(user.status)}</dd>`;

  byId('detailBlockBtn').textContent = user.status === 'Active' ? 'Block user' : 'Unblock user';
  byId('detailBlockBtn').className = 'btn ' + (user.status === 'Active' ? 'btn-outline-danger' : 'btn-primary');
  detailModal.show();
}

// ---------- Block / unblock ----------

function toggleBlock(user) {
  // Backend will be connected here later (PUT /api/admin/users/:id/block)
  user.status = user.status === 'Active' ? 'Blocked' : 'Active';
  showMessage(user.name + (user.status === 'Blocked' ? ' is now blocked and cannot log in.' : ' is unblocked.'));
  render();
}

// ---------- Events (event delegation) ----------

byId('userRows').addEventListener('click', (event) => {
  const view = event.target.closest('[data-view]');
  const block = event.target.closest('[data-block]');
  const del = event.target.closest('[data-delete]');

  if (view) {
    openDetails(users.find((u) => u.id === Number(view.dataset.view)));
  }
  if (block) {
    toggleBlock(users.find((u) => u.id === Number(block.dataset.block)));
  }
  if (del) {
    const user = users.find((u) => u.id === Number(del.dataset.delete));
    deleteUserId = user.id;
    byId('deleteUserText').textContent = 'This removes ' + user.name + ' (' + user.email +
      ') and all of their data. This cannot be undone.';
    deleteUserModal.show();
  }
});

byId('detailBlockBtn').addEventListener('click', () => {
  toggleBlock(users.find((u) => u.id === openUserId));
  detailModal.hide();
});

byId('confirmDeleteUser').addEventListener('click', () => {
  // Backend will be connected here later (DELETE /api/admin/users/:id)
  const user = users.find((u) => u.id === deleteUserId);
  users = users.filter((u) => u.id !== deleteUserId);
  deleteUserModal.hide();
  showMessage(user.name + ' was deleted.');
  render();
});

['userSearch', 'statusFilter', 'userSort'].forEach((id) => {
  byId(id).addEventListener('input', render);
});

render();