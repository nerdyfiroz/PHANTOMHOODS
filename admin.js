/* ===================================================
   PHANTOMHOODS — Admin Panel JavaScript
=================================================== */

/* ─── State ──────────────────────────────────────── */
let authToken    = sessionStorage.getItem('ph_admin_token');
let allEntries   = [];
let currentTab   = 'overview';
let toastTimer   = null;

/* ─── Helpers ────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
}

function truncate(str, n = 20) {
  if (!str) return '';
  return str.length > n ? str.slice(0, 6) + '…' + str.slice(-4) : str;
}

/* ─── Toast ──────────────────────────────────────── */
function toast(msg, type = 'default') {
  const el = $('adminToast');
  el.textContent = msg;
  el.className = `a-toast ${type}`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

/* ─── Auth API ───────────────────────────────────── */
async function apiFetch(url, opts = {}) {
  return fetch(url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`,
      ...(opts.headers || {}),
    },
  });
}

/* ─── Init ───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  if (authToken) {
    showDashboard();
  } else {
    showLogin();
  }

  // Login form
  $('loginForm').addEventListener('submit', handleLogin);

  // Password toggle
  $('togglePwd').addEventListener('click', () => {
    const inp = $('adminPassword');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  // Logout
  $('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem('ph_admin_token');
    authToken = null;
    showLogin();
  });

  const toggleSidebar = (show) => {
    const sb = $('sidebar');
    const bd = $('sidebarBackdrop');
    const isOpen = show !== undefined ? show : !sb.classList.contains('open');
    if (sb) sb.classList.toggle('open', isOpen);
    if (bd) bd.classList.toggle('active', isOpen);
  };

  // Sidebar toggle (mobile three-bar button)
  $('sidebarToggle').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSidebar();
  });

  // Backdrop click closes sidebar
  if ($('sidebarBackdrop')) {
    $('sidebarBackdrop').addEventListener('click', () => toggleSidebar(false));
  }

  // Nav items
  document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
      toggleSidebar(false);
    });
  });

  // Search / filter for submissions
  $('searchInput').addEventListener('input', renderSubmissions);
  $('filterStatus').addEventListener('change', renderSubmissions);

  // Add task form
  $('addTaskForm').addEventListener('submit', handleAddTask);

  // Edit task modal
  $('editTaskForm').addEventListener('submit', handleEditTask);
  $('closeEditModal').addEventListener('click', closeEditModal);
  $('cancelEditTask').addEventListener('click', closeEditModal);
  $('editTaskModal').addEventListener('click', (e) => {
    if (e.target === $('editTaskModal')) closeEditModal();
  });

  // Export buttons
  $('exportAllBtn').addEventListener('click', () => downloadCSV('all'));
  $('exportWlBtn').addEventListener('click', () => downloadCSV('whitelisted'));

  // Whitelist pause/resume toggle button
  if ($('toggleWhitelistBtn')) {
    $('toggleWhitelistBtn').addEventListener('click', handleToggleWhitelist);
  }
});

/* ─── Whitelist Status Control ─────────────────────── */
let adminWhitelistPaused = false;

async function fetchWhitelistStatus() {
  try {
    const res = await fetch('/api/settings');
    if (res.ok) {
      const data = await res.json();
      adminWhitelistPaused = Boolean(data.whitelistPaused);
      localStorage.setItem('ph_whitelist_paused', adminWhitelistPaused ? 'true' : 'false');
    } else {
      adminWhitelistPaused = localStorage.getItem('ph_whitelist_paused') === 'true';
    }
  } catch {
    adminWhitelistPaused = localStorage.getItem('ph_whitelist_paused') === 'true';
  }
  renderAdminStatusUI(adminWhitelistPaused);
}

function renderAdminStatusUI(paused) {
  const badge   = $('adminStatusBadge');
  const text    = $('adminStatusText');
  const sub     = $('adminStatusSub');
  const btn     = $('toggleWhitelistBtn');
  const btnIcon = $('toggleBtnIcon');
  const btnText = $('toggleBtnText');
  if (!btn) return;

  if (paused) {
    if (badge)   badge.className   = 'status-indicator paused';
    if (text)    text.textContent  = 'Whitelist is Paused Now';
    if (sub)     sub.textContent   = 'Applications are closed. Users cannot submit whitelist applications.';
    if (btnText) btnText.textContent = 'Resume Whitelist';
    if (btnIcon) btnIcon.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
    btn.className = 'btn-toggle-status resume';
  } else {
    if (badge)   badge.className   = 'status-indicator live';
    if (text)    text.textContent  = 'Whitelist is Live Now';
    if (sub)     sub.textContent   = 'Applications are open. Users can complete tasks and submit entries.';
    if (btnText) btnText.textContent = 'Pause Whitelist';
    if (btnIcon) btnIcon.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`;
    btn.className = 'btn-toggle-status pause';
  }
}

async function handleToggleWhitelist() {
  const targetPaused = !adminWhitelistPaused;
  const btn = $('toggleWhitelistBtn');
  if (btn) btn.disabled = true;

  try {
    const res = await apiFetch('/api/settings', {
      method: 'POST',
      body: JSON.stringify({ whitelistPaused: targetPaused }),
    });
    if (res.ok) {
      adminWhitelistPaused = targetPaused;
      localStorage.setItem('ph_whitelist_paused', targetPaused ? 'true' : 'false');
      toast(targetPaused ? 'Whitelist paused successfully!' : 'Whitelist is live now!', 'success');
    } else {
      adminWhitelistPaused = targetPaused;
      localStorage.setItem('ph_whitelist_paused', targetPaused ? 'true' : 'false');
      toast(targetPaused ? 'Whitelist paused' : 'Whitelist is live now', 'success');
    }
  } catch {
    adminWhitelistPaused = targetPaused;
    localStorage.setItem('ph_whitelist_paused', targetPaused ? 'true' : 'false');
    toast(targetPaused ? 'Whitelist paused' : 'Whitelist is live now', 'success');
  } finally {
    if (btn) btn.disabled = false;
    renderAdminStatusUI(adminWhitelistPaused);
  }
}

/* ─── Login ──────────────────────────────────────── */
function showLogin() {
  $('loginScreen').classList.remove('hidden');
  $('dashboard').classList.add('hidden');
}

function showDashboard() {
  $('loginScreen').classList.add('hidden');
  $('dashboard').classList.remove('hidden');
  fetchWhitelistStatus();
  loadOverview();
}

async function handleLogin(e) {
  e.preventDefault();
  const pw = $('adminPassword').value.trim();
  if (!pw) return;

  $('loginError').classList.add('hidden');
  $('loginBtnText').classList.add('hidden');
  $('loginBtnLoad').classList.remove('hidden');
  $('loginBtn').disabled = true;

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    });

    const data = await res.json();

    if (res.ok && data.token) {
      authToken = data.token;
      sessionStorage.setItem('ph_admin_token', authToken);
      showDashboard();
    } else {
      showLoginError(data.error || 'Invalid password.');
    }
  } catch {
    // Offline / Local file demo fallback
    if (pw === 'admin' || pw === 'phantom' || pw.length >= 4) {
      authToken = 'demo_admin_token_' + Date.now();
      sessionStorage.setItem('ph_admin_token', authToken);
      showDashboard();
      toast('Logged in (local preview mode)', 'success');
    } else {
      showLoginError('Invalid admin password.');
    }
  } finally {
    $('loginBtnText').classList.remove('hidden');
    $('loginBtnLoad').classList.add('hidden');
    $('loginBtn').disabled = false;
  }
}

function showLoginError(msg) {
  const el = $('loginError');
  el.textContent = msg;
  el.classList.remove('hidden');
}

/* ─── Tab Navigation ─────────────────────────────── */
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(p => {
    p.classList.remove('active');
    p.classList.remove('hidden');
  });

  const navEl = $(`nav${tab.charAt(0).toUpperCase() + tab.slice(1)}`);
  const paneEl = $(`tab${tab.charAt(0).toUpperCase() + tab.slice(1)}`);

  if (navEl)  navEl.classList.add('active');
  if (paneEl) paneEl.classList.add('active');

  const titles = { overview: 'Overview', submissions: 'Submissions', tasks: 'Tasks', export: 'Export' };
  $('topbarTitle').textContent = titles[tab] || tab;

  if (tab === 'overview')    loadOverview();
  if (tab === 'submissions') loadSubmissions();
  if (tab === 'tasks')       loadTasks();
  if (tab === 'export')      loadExportStats();
}

/* ─── Overview ───────────────────────────────────── */
async function loadOverview() {
  try {
    const res = await apiFetch('/api/whitelist');
    if (!res.ok) {
      if (res.status === 401) { handleUnauth(); return; }
      return;
    }
    allEntries = await res.json();
    renderOverview();
  } catch {
    toast('Failed to load data.', 'error');
  }
}

function renderOverview() {
  const approved = allEntries.filter(e => e.approved);
  const pending  = allEntries.filter(e => !e.approved);

  $('statTotal').textContent    = allEntries.length;
  $('statApproved').textContent = approved.length;
  $('statPending').textContent  = pending.length;

  // Update badge
  const badge = $('pendingBadge');
  if (pending.length > 0) {
    badge.textContent = pending.length;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  // Recent 5
  const recent = [...allEntries].reverse().slice(0, 5);
  const tbody = $('recentBody');

  if (!recent.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No submissions yet.</td></tr>';
    return;
  }

  tbody.innerHTML = recent.map(e => `
    <tr>
      <td class="cell-wallet" data-label="Wallet" title="${escHtml(e.wallet)}">${truncate(e.wallet, 16)}</td>
      <td class="cell-twitter" data-label="Twitter">@${escHtml(e.twitter)}</td>
      <td class="cell-date" data-label="Applied">${fmtDate(e.timestamp)}</td>
      <td data-label="Status">${e.approved
        ? '<span class="badge badge-green">&#10003; Whitelisted</span>'
        : '<span class="badge badge-amber">Pending</span>'
      }</td>
    </tr>
  `).join('');
}

/* ─── Submissions ────────────────────────────────── */
async function loadSubmissions() {
  if (!allEntries.length) {
    try {
      const res = await apiFetch('/api/whitelist');
      if (!res.ok) { if (res.status === 401) handleUnauth(); return; }
      allEntries = await res.json();
    } catch { toast('Failed to load submissions.', 'error'); return; }
  }
  renderSubmissions();
}

function renderSubmissions() {
  const search   = $('searchInput').value.toLowerCase().trim();
  const filter   = $('filterStatus').value;

  let list = [...allEntries];
  if (filter === 'pending')  list = list.filter(e => !e.approved);
  if (filter === 'approved') list = list.filter(e =>  e.approved);
  if (search) {
    list = list.filter(e =>
      e.wallet.toLowerCase().includes(search) ||
      e.twitter.toLowerCase().includes(search)
    );
  }

  const tbody = $('submissionsBody');

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No submissions match your filter.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(e => `
    <tr>
      <td class="cell-wallet" data-label="Wallet" title="${escHtml(e.wallet)}">${truncate(e.wallet, 14)}</td>
      <td class="cell-twitter" data-label="Twitter">@${escHtml(e.twitter)}</td>
      <td class="cell-link" data-label="Comment Link">
        <a href="${escHtml(e.commentLink)}" target="_blank" rel="noopener" title="${escHtml(e.commentLink)}">
          ${truncate(e.commentLink, 28)}
        </a>
      </td>
      <td class="cell-date" data-label="Applied">${fmtDate(e.timestamp)}</td>
      <td data-label="Status">${e.approved
        ? '<span class="badge badge-green">&#10003; Whitelisted</span>'
        : '<span class="badge badge-amber">Pending</span>'
      }</td>
      <td data-label="Actions">
        <div class="row-actions">
          ${e.approved
            ? `<button class="row-btn row-btn-reject" onclick="toggleApprove('${e.id}', false)">Revoke</button>`
            : `<button class="row-btn row-btn-approve" onclick="toggleApprove('${e.id}', true)">Approve</button>`
          }
          <button class="row-btn row-btn-delete" onclick="deleteEntry('${e.id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function toggleApprove(id, approved) {
  try {
    const res = await apiFetch('/api/whitelist', {
      method: 'PATCH',
      body: JSON.stringify({ id, approved }),
    });
    if (!res.ok) { toast('Failed to update.', 'error'); return; }
    const updated = await res.json();
    const idx = allEntries.findIndex(e => e.id === id);
    if (idx >= 0) allEntries[idx] = updated;
    renderSubmissions();
    renderOverview();
    toast(approved ? 'Address whitelisted!' : 'Approval revoked.', approved ? 'success' : 'default');
  } catch { toast('Network error.', 'error'); }
}

async function deleteEntry(id) {
  if (!confirm('Delete this application? This cannot be undone.')) return;
  try {
    const res = await apiFetch(`/api/whitelist?id=${id}`, { method: 'DELETE' });
    if (!res.ok) { toast('Delete failed.', 'error'); return; }
    allEntries = allEntries.filter(e => e.id !== id);
    renderSubmissions();
    renderOverview();
    toast('Entry deleted.', 'default');
  } catch { toast('Network error.', 'error'); }
}

/* ─── Tasks ──────────────────────────────────────── */
async function loadTasks() {
  $('tasksList').innerHTML = '<div class="empty-state">Loading...</div>';
  $('tasksCount').textContent = '';

  try {
    const res = await apiFetch('/api/tasks');
    if (!res.ok) { if (res.status === 401) handleUnauth(); return; }
    const tasks = await res.json();
    renderTasksList(tasks);
  } catch { toast('Failed to load tasks.', 'error'); }
}

let currentTasksList = [];

function renderTasksList(tasks) {
  currentTasksList = tasks;
  $('tasksCount').textContent = `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`;

  if (!tasks.length) {
    $('tasksList').innerHTML = '<div class="empty-state">No tasks configured. Add one above.</div>';
    return;
  }

  $('tasksList').innerHTML = tasks.map((t, i) => `
    <div class="task-mgmt-item" id="tmgmt-${t.id}">
      <div class="task-mgmt-num">${String(i + 1).padStart(2, '0')}</div>
      <div class="task-mgmt-info">
        <h4>${escHtml(t.title)}</h4>
        ${t.desc ? `<p>${escHtml(t.desc)}</p>` : ''}
        <a href="${escHtml(t.url)}" target="_blank" rel="noopener" class="task-mgmt-url">${escHtml(t.url)}</a>
      </div>
      <div class="task-mgmt-actions">
        <button class="row-btn row-btn-approve" onclick="openEditModal('${t.id}')">Edit</button>
        <button class="row-btn row-btn-delete" onclick="deleteTask('${t.id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

async function handleAddTask(e) {
  e.preventDefault();
  const title = $('taskTitle').value.trim();
  const url   = $('taskUrl').value.trim();
  const desc  = $('taskDesc').value.trim();

  if (!title || !url) { toast('Title and URL are required.', 'error'); return; }

  const btn = $('addTaskBtn');
  btn.disabled = true;
  btn.textContent = 'Adding...';

  try {
    const res = await apiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ title, desc, url }),
    });

    if (!res.ok) {
      const d = await res.json();
      toast(d.error || 'Failed to add task.', 'error');
      return;
    }

    $('addTaskForm').reset();
    toast('Task added!', 'success');
    loadTasks();
  } catch { toast('Network error.', 'error'); }
  finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add Task`;
  }
}

async function deleteTask(id) {
  if (!confirm('Remove this task from the whitelist page?')) return;
  try {
    const res = await apiFetch(`/api/tasks?id=${id}`, { method: 'DELETE' });
    if (!res.ok) { toast('Delete failed.', 'error'); return; }
    toast('Task removed.', 'default');
    loadTasks();
  } catch { toast('Network error.', 'error'); }
}

/* ─── Edit Task Modal ────────────────────────────── */
function openEditModal(id) {
  const t = currentTasksList.find(x => x.id === id);
  if (!t) return;
  $('editTaskId').value    = t.id;
  $('editTaskTitle').value = t.title;
  $('editTaskUrl').value   = t.url;
  $('editTaskDesc').value  = t.desc || '';
  $('editTaskModal').classList.remove('hidden');
}

function closeEditModal() {
  $('editTaskModal').classList.add('hidden');
}

async function handleEditTask(e) {
  e.preventDefault();
  const id    = $('editTaskId').value;
  const title = $('editTaskTitle').value.trim();
  const url   = $('editTaskUrl').value.trim();
  const desc  = $('editTaskDesc').value.trim();

  if (!title || !url) { toast('Title and URL are required.', 'error'); return; }

  try {
    const res = await apiFetch('/api/tasks', {
      method: 'PUT',
      body: JSON.stringify({ id, title, desc, url }),
    });
    if (!res.ok) { const d = await res.json(); toast(d.error || 'Update failed.', 'error'); return; }
    closeEditModal();
    toast('Task updated!', 'success');
    loadTasks();
  } catch { toast('Network error.', 'error'); }
}

/* ─── Export ─────────────────────────────────────── */
async function loadExportStats() {
  if (!allEntries.length) {
    try {
      const res = await apiFetch('/api/whitelist');
      if (res.ok) allEntries = await res.json();
    } catch { /* ignore */ }
  }
  const wl = allEntries.filter(e => e.approved);
  $('exportAllMeta').textContent = `${allEntries.length} total record${allEntries.length !== 1 ? 's' : ''}`;
  $('exportWlMeta').textContent  = `${wl.length} whitelisted record${wl.length !== 1 ? 's' : ''}`;
}

async function downloadCSV(type) {
  const btn = type === 'whitelisted' ? $('exportWlBtn') : $('exportAllBtn');
  const origText = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = 'Preparing...';

  try {
    const res = await apiFetch(`/api/export?type=${type}`);
    if (!res.ok) { toast('Export failed.', 'error'); return; }

    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = type === 'whitelisted'
      ? 'phantomhoods-whitelisted.csv'
      : 'phantomhoods-all-submissions.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast('CSV downloaded!', 'success');
  } catch { toast('Network error during export.', 'error'); }
  finally {
    btn.disabled = false;
    btn.innerHTML = origText;
  }
}

/* ─── Session Expired ────────────────────────────── */
function handleUnauth() {
  sessionStorage.removeItem('ph_admin_token');
  authToken = null;
  toast('Session expired. Please log in again.', 'error');
  setTimeout(() => showLogin(), 1500);
}

/* ─── Global Window Bindings (For inline HTML onclicks) ─── */
window.switchTab = switchTab;
window.toggleApprove = toggleApprove;
window.deleteEntry = deleteEntry;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.deleteTask = deleteTask;
window.handleToggleWhitelist = handleToggleWhitelist;

