// Gurukul Hub — Main SPA Controller & PW-Style Navigation Shell
import { store } from './store.js';
import { icon } from './icons.js';
import { esc, initials, timeAgo, showToast } from './utils.js';
import { renderAuthPage } from './pages/auth.js';
import { renderDashboardPage, renderApprovalGateScreen } from './pages/dashboards.js';
import { renderBatchesExplorerPage } from './pages/classroom.js';
import { renderVaultPage } from './pages/vault.js';
import { renderAiDoubtPage } from './pages/ai-doubt.js';
import { renderInboxPage, openAskSirModal, selectThreadAndOpen } from './pages/inbox.js';
import { renderNoticesPage } from './pages/notices.js';
import { renderBatchesPage, renderTeachersPage, renderStudentsPage, renderModerationPage, renderSettingsPage } from './pages/admin.js';

let currentRoute = 'dashboard';
let sidebarOpen = false;
let renderTimer = null;

function getNavItems(user) {
  const unreadInbox = store.getUnreadInboxCount(user);
  const unreadNotices = store.getUnreadNoticeCount(user);
  const pendingTeachers = user.role === 'admin'
    ? store.state.users.filter((u) => u.role === 'teacher' && store.isTeacherPending(u) && !store.isUserBlocked(u)).length
    : 0;

  const items = [
    { id: 'dashboard', label: 'Home', shortLabel: 'Home', icon: 'home', group: 'Learning' },
    { id: 'classroom', label: user.role === 'admin' ? 'Classrooms' : 'My Batches', shortLabel: 'Batches', icon: 'layers', group: 'Learning' },
    { id: 'vault', label: 'Notes & PYQ Vault', shortLabel: 'Vault', icon: 'vault', group: 'Learning' },
    { id: 'ai', label: 'AI Doubt Solver', shortLabel: 'Doubts', icon: 'sparkles', group: 'Learning' },
    { id: 'notices', label: 'Live Notices', shortLabel: 'Notices', icon: 'megaphone', group: 'Connect', badge: unreadNotices },
    { id: 'inbox', label: user.role === 'student' ? 'Ask Sir Inbox' : 'Student Doubts', shortLabel: 'Inbox', icon: 'message', group: 'Connect', badge: unreadInbox },
  ];

  if (user.role === 'admin') {
    items.push(
      { id: 'batches', label: 'Manage Batches', shortLabel: 'Batches', icon: 'key', group: 'Super Admin' },
      { id: 'teachers', label: 'Teachers & Approvals', shortLabel: 'Faculty', icon: 'briefcase', group: 'Super Admin', badge: pendingTeachers },
      { id: 'students', label: 'Students', shortLabel: 'Students', icon: 'graduation', group: 'Super Admin' },
      { id: 'moderate', label: 'Moderation', shortLabel: 'Moderate', icon: 'shield', group: 'Super Admin' },
      { id: 'settings', label: 'App Settings', shortLabel: 'Settings', icon: 'settings', group: 'Super Admin' }
    );
  }
  return items;
}

const ROUTE_META = {
  dashboard: { title: 'Home', crumb: 'PW-Style Dashboard' },
  classroom: { title: 'Batch Classroom', crumb: 'Subjects • Schedule • Notices • Ask Sir' },
  vault: { title: 'Notes, DPPs & PYQ Vault', crumb: 'All Study Materials' },
  ai: { title: '24/7 AI Doubt Solver', crumb: 'Instant Step-by-Step Help' },
  inbox: { title: 'Ask Sir Inbox', crumb: 'Student ↔ Faculty Doubt Box' },
  notices: { title: 'Live Notice Board', crumb: 'Announcements & Updates' },
  batches: { title: 'Batches & Access Codes', crumb: 'Super Admin Control' },
  teachers: { title: 'Teacher Approvals & Permissions', crumb: 'Super Admin Control' },
  students: { title: 'Students Management', crumb: 'Super Admin Control' },
  moderate: { title: 'Content Moderation', crumb: 'Super Admin Control' },
  settings: { title: 'App-Wide Settings', crumb: 'Super Admin Control' },
};

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal ${size === 'lg' ? 'modal-lg' : ''}">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="btn btn-ghost btn-icon" data-modal-close aria-label="Close modal">${icon('x', 18)}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  root.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', closeModal));
  const backdrop = root.querySelector('.modal-backdrop');
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
  if (onMount) onMount(root);
}

function openNotificationsModal(user) {
  const notices = store.getVisibleNotices(user).slice(0, 8);
  openModal({
    title: `Live Notices (${store.getUnreadNoticeCount(user)} unread)`,
    bodyHtml: notices.length ? `
      <div style="display:flex;flex-direction:column;gap:10px">
        ${notices.map((n) => `
          <div style="padding:12px 14px;border-radius:12px;border:1px solid ${n.priority === 'urgent' ? 'var(--danger-border)' : 'var(--border)'};background:${n.priority === 'urgent' ? 'var(--danger-soft)' : 'var(--surface-muted)'}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
              <span class="badge ${n.priority === 'urgent' ? 'badge-danger' : n.priority === 'important' ? 'badge-accent' : 'badge-info'}">${esc(n.category)}</span>
              <span style="font-size:0.72rem;color:var(--text-muted)">${timeAgo(n.createdAt)}</span>
            </div>
            <div style="font-weight:700;font-size:0.9rem;color:var(--text)">${!(n.readBy || []).includes(user.id) ? '● ' : ''}${esc(n.title)}</div>
            <div style="font-size:0.81rem;color:var(--text-secondary);margin-top:3px">${esc(n.body.slice(0, 140))}${n.body.length > 140 ? '…' : ''}</div>
          </div>
        `).join('')}
      </div>
    ` : `<p style="color:var(--text-muted)">No notices yet.</p>`,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="notif-mark-all">Mark All Read</button>
      <button type="button" class="btn btn-primary" id="notif-open-board">Open Notices</button>
    `,
    onMount: (m) => {
      m.querySelector('#notif-mark-all').addEventListener('click', () => { store.markAllNoticesRead(user); closeModal(); showToast('All notices marked read', 'success'); renderApp(); });
      m.querySelector('#notif-open-board').addEventListener('click', () => { closeModal(); navigate('notices'); });
    },
  });
}

function navigate(routeId) {
  const user = store.getCurrentUser();
  if (!user) return renderApp();
  const allowed = getNavItems(user).map((i) => i.id);
  currentRoute = allowed.includes(routeId) ? routeId : 'dashboard';
  sidebarOpen = false;
  if (window.location.hash !== `#/${currentRoute}`) {
    window.history.replaceState(null, '', `#/${currentRoute}`);
  }
  renderApp();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function scheduleRealtimeRender() {
  const activeTag = document.activeElement?.tagName;
  const modalOpen = Boolean(document.getElementById('modal-root')?.innerHTML.trim());
  if (modalOpen) return;
  if (store.getCurrentUser() && (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT')) return;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => renderApp(), 60);
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!store.authReady) {
    root.innerHTML = `<div class="boot-loader"><div class="boot-spinner"></div><p>Connecting to Gurukul Hub…</p></div>`;
    return;
  }

  const user = store.getCurrentUser();
  if (!user) {
    renderAuthPage(root, () => {
      currentRoute = 'dashboard';
      window.history.replaceState(null, '', '#/dashboard');
      renderApp();
    });
    return;
  }

  // Strict Teacher Approval & Blocked Account Gate — zero batch data exposed
  if (!store.isUserApprovedAndActive(user)) {
    renderApprovalGateScreen(root, user, {
      onLogout: async () => { await store.logout(); showToast('Signed out', 'info'); renderApp(); },
      onRefresh: () => renderApp(),
    });
    return;
  }

  const navItems = getNavItems(user);
  if (!navItems.some((i) => i.id === currentRoute)) currentRoute = 'dashboard';

  const { settings } = store.state;
  const roleLabel = user.role === 'admin' ? 'Super Admin' : user.role === 'teacher' ? 'Teacher' : 'Student';
  const studentBatch = user.role === 'student' ? store.getBatch(user.batchId) : null;
  const unreadNotices = store.getUnreadNoticeCount(user);
  const meta = ROUTE_META[currentRoute] || ROUTE_META.dashboard;

  const groups = [...new Set(navItems.map((i) => i.group))];
  const sidebarNavHtml = groups.map((g) => `
    <div class="nav-section-label">${esc(g)}</div>
    ${navItems.filter((i) => i.group === g).map((item) => `
      <button type="button" class="nav-item ${currentRoute === item.id ? 'active' : ''}" data-nav-item="${esc(item.id)}">
        ${icon(item.icon, 18)}
        <span>${esc(item.label)}</span>
        ${item.badge > 0 ? `<span class="nav-badge badge-count">${item.badge}</span>` : ''}
      </button>
    `).join('')}
  `).join('');

  // Exact PW-style mobile bottom navigation tabs
  const byId = (id) => navItems.find((i) => i.id === id);
  const bottomItems = user.role === 'admin'
    ? [byId('dashboard'), byId('batches'), byId('teachers'), byId('students'), byId('moderate')].filter(Boolean)
    : [byId('dashboard'), byId('classroom'), byId('ai'), byId('notices'), byId('inbox')].filter(Boolean);

  root.innerHTML = `
    <div class="shell">
      <div class="sidebar-overlay ${sidebarOpen ? 'open' : ''}" id="sidebar-overlay"></div>
      <aside class="sidebar ${sidebarOpen ? 'open' : ''}" id="sidebar" aria-label="Primary Navigation">
        <div class="sidebar-brand">
          ${icon('logo', 32)}
          <div style="min-width:0">
            <div class="sidebar-brand-title">${esc(settings.instituteName.split(' ').slice(0, 2).join(' '))}</div>
            <div class="sidebar-brand-sub">Session ${esc(settings.session)}</div>
          </div>
        </div>

        <div class="sidebar-context">
          <div class="sidebar-role-tag">
            <span>${esc(roleLabel)} Portal</span>
            ${icon(user.role === 'admin' ? 'shield' : user.role === 'teacher' ? 'briefcase' : 'graduation', 13)}
          </div>
          <div class="sidebar-context-main">
            ${user.role === 'student'
              ? esc(studentBatch?.name || 'No Batch Assigned')
              : user.role === 'teacher'
              ? esc((user.subjects || ['Faculty']).join(', '))
              : 'Owner • Full Access'}
          </div>
          ${user.role === 'student' && studentBatch ? `<div class="sidebar-context-sub">Code: ${esc(studentBatch.code)}</div>` : ''}
        </div>

        <nav class="sidebar-nav">${sidebarNavHtml}</nav>

        <div class="sidebar-footer">
          ${store.isDemoMode() ? `
            <div style="display:flex;align-items:center;gap:6px;font-size:0.72rem;font-weight:700;color:var(--warning);margin-bottom:6px">
              <span style="width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block"></span>
              <span>Demo Preview (Offline)</span>
            </div>
            <div class="role-switcher-mini">
              <select class="role-switcher-select" id="demo-role-switch" aria-label="Switch Demo Role">
                ${store.state.users.map((u) => {
                  const tag = u.role === 'admin' ? 'Owner' : u.role === 'teacher' ? (store.isTeacherPending(u) ? 'Pending Teacher' : 'Teacher') : 'Student';
                  return `<option value="${esc(u.id)}" ${u.id === user.id ? 'selected' : ''}>${esc(u.name)} (${tag})</option>`;
                }).join('')}
              </select>
            </div>
          ` : `
            <div style="display:flex;align-items:center;gap:6px;font-size:0.72rem;font-weight:600;color:var(--success);margin-bottom:10px">
              <span style="width:7px;height:7px;border-radius:50%;background:var(--success);display:inline-block"></span>
              <span>Firebase Real-Time Sync</span>
            </div>
          `}
          <div class="sidebar-user">
            <div class="avatar avatar-sm avatar-${esc(user.role)}">${esc(initials(user.name))}</div>
            <div class="sidebar-user-meta">
              <div class="sidebar-user-name">${esc(user.name)}</div>
              <div class="sidebar-user-email">${esc(user.email)}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-icon" id="btn-logout" title="Sign Out" aria-label="Sign Out">${icon('logout', 16)}</button>
          </div>
        </div>
      </aside>

      <div class="main-area">
        ${settings.globalAlertBanner ? `
          <div class="global-alert-bar" role="status">${icon('alertTriangle', 15)} <span>${esc(settings.globalAlertBanner)}</span></div>
        ` : ''}

        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="btn btn-ghost btn-icon menu-btn" id="btn-open-menu" aria-label="Open menu">${icon('menu', 20)}</button>
            <div style="min-width:0">
              <div class="page-heading">${esc(meta.title)}</div>
              <div class="page-crumb">${esc(settings.instituteName)} / ${esc(meta.crumb)}</div>
            </div>
          </div>
          <div class="topbar-right">
            <button type="button" class="btn btn-ghost btn-icon notif-btn" id="btn-notif" title="Live Notices" aria-label="Open Live Notices">
              ${icon('bell', 19)}
              ${unreadNotices > 0 ? `<span class="notif-dot">${unreadNotices}</span>` : ''}
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-topbar-logout">
              ${icon('logout', 14)} <span class="hide-xs">Sign Out</span>
            </button>
          </div>
        </header>

        <main class="content" id="page-content"></main>
      </div>

      <nav class="bottom-nav" aria-label="Mobile Navigation">
        ${bottomItems.map((item) => `
          <button type="button" class="bottom-nav-item ${currentRoute === item.id ? 'active' : ''}" data-nav-item="${esc(item.id)}">
            ${icon(item.icon, 20)}
            <span>${esc(item.shortLabel || item.label)}</span>
            ${item.badge > 0 ? `<span class="bn-dot"></span>` : ''}
          </button>
        `).join('')}
      </nav>
    </div>
  `;

  root.querySelectorAll('[data-nav-item]').forEach((btn) => btn.addEventListener('click', () => navigate(btn.dataset.navItem)));
  const toggleMenu = (open) => {
    sidebarOpen = open;
    root.querySelector('#sidebar')?.classList.toggle('open', open);
    root.querySelector('#sidebar-overlay')?.classList.toggle('open', open);
  };
  root.querySelector('#btn-open-menu')?.addEventListener('click', () => toggleMenu(!sidebarOpen));
  root.querySelector('#sidebar-overlay')?.addEventListener('click', () => toggleMenu(false));
  root.querySelector('#btn-notif')?.addEventListener('click', () => openNotificationsModal(user));

  const doLogout = async () => { await store.logout(); showToast('Signed out', 'info'); renderApp(); };
  root.querySelector('#btn-logout')?.addEventListener('click', doLogout);
  root.querySelector('#btn-topbar-logout')?.addEventListener('click', doLogout);
  root.querySelector('#demo-role-switch')?.addEventListener('change', (e) => {
    if (store.switchDemoUser(e.target.value)) {
      currentRoute = 'dashboard';
      renderApp();
    }
  });

  const pageContainer = root.querySelector('#page-content');
  const ctx = {
    navigate, openModal, closeModal, rerender: renderApp,
    openNewDoubtToSir: (prefill) => {
      const teachers = store.state.users.filter((u) => u.role === 'teacher' && store.isUserApprovedAndActive(u) && (u.batchIds || []).includes(user.batchId));
      openAskSirModal(user, teachers, openModal, closeModal, (created) => { selectThreadAndOpen(created.id); navigate('inbox'); }, prefill);
    },
  };

  try {
    switch (currentRoute) {
      case 'dashboard': renderDashboardPage(pageContainer, user, ctx); break;
      case 'classroom': renderBatchesExplorerPage(pageContainer, user, ctx); break;
      case 'vault': renderVaultPage(pageContainer, user, ctx); break;
      case 'ai': renderAiDoubtPage(pageContainer, user, ctx); break;
      case 'inbox': renderInboxPage(pageContainer, user, ctx); break;
      case 'notices': renderNoticesPage(pageContainer, user, ctx); break;
      case 'batches': renderBatchesPage(pageContainer, user, ctx); break;
      case 'teachers': renderTeachersPage(pageContainer, user, ctx); break;
      case 'students': renderStudentsPage(pageContainer, user, ctx); break;
      case 'moderate': renderModerationPage(pageContainer, user, ctx); break;
      case 'settings': renderSettingsPage(pageContainer, user, { openModal, closeModal, onReset: () => renderApp() }); break;
      default: renderDashboardPage(pageContainer, user, ctx);
    }
  } catch (err) {
    console.error('Page render error:', err);
    pageContainer.innerHTML = `<div class="card empty-state"><h3>Something went wrong</h3><p>${esc(err.message)}</p></div>`;
  }
}

store.subscribe(() => scheduleRealtimeRender());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

const initialHash = window.location.hash.replace(/^#\/?/, '');
if (initialHash && ROUTE_META[initialHash]) currentRoute = initialHash;

window.addEventListener('hashchange', () => {
  const next = window.location.hash.replace(/^#\/?/, '');
  if (next && next !== currentRoute && ROUTE_META[next]) {
    currentRoute = next;
    renderApp();
  }
});

renderApp();
