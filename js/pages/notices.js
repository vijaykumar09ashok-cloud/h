// Live Notice Board — Instant announcements, closures, extra classes & exam updates
import { store } from '../store.js';
import { icon } from '../icons.js';
import { esc, timeAgo, formatDate, showToast } from '../utils.js';

let noticeFilter = {
  category: 'all',
  batchId: 'all',
};

const CATEGORIES = ['Closure', 'Extra Class', 'Exam Update', 'General'];

export function renderNoticesPage(container, user, { openModal, closeModal }) {
  const canPost = store.canUserPostNotices(user);
  const visibleBatches = store.getVisibleBatches(user);
  const allNotices = store.getVisibleNotices(user);
  const unreadCount = allNotices.filter((n) => !(n.readBy || []).includes(user.id)).length;

  const filtered = allNotices.filter((n) => {
    if (noticeFilter.category !== 'all' && n.category !== noticeFilter.category) return false;
    if (canPost && noticeFilter.batchId !== 'all' && n.batchId !== noticeFilter.batchId) return false;
    return true;
  });

  const priBadge = (p) => {
    if (p === 'urgent') return `<span class="badge badge-danger"><span class="live-dot"></span> Urgent</span>`;
    if (p === 'important') return `<span class="badge badge-accent">Important</span>`;
    return `<span class="badge badge-info">Info</span>`;
  };

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Live Notice Board</h2>
        <p>${canPost
          ? 'Post instant coaching closures, extra class timings, and exam updates to batches.'
          : 'Real-time institute announcements pinned for your batch.'}</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${unreadCount > 0 ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-read-all">${icon('check', 14)} Mark All Read (${unreadCount})</button>` : ''}
        ${canPost ? `<button type="button" class="btn btn-primary" id="btn-post-notice">${icon('megaphone', 16)} Post Notice</button>` : ''}
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:16px">
      <div class="pill-tabs" style="margin-bottom:0">
        <button type="button" class="pill-tab ${noticeFilter.category === 'all' ? 'active' : ''}" data-ncat="all">All (${allNotices.length})</button>
        ${CATEGORIES.map((c) => {
          const cnt = allNotices.filter((n) => n.category === c).length;
          return `<button type="button" class="pill-tab ${noticeFilter.category === c ? 'active' : ''}" data-ncat="${esc(c)}">${esc(c)} (${cnt})</button>`;
        }).join('')}
      </div>
      ${canPost ? `
        <select class="select" id="notice-batch-filter" style="width:auto;min-width:170px">
          <option value="all">All Audiences</option>
          ${visibleBatches.map((b) => `<option value="${esc(b.id)}" ${noticeFilter.batchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      ` : ''}
    </div>

    ${filtered.length ? `
      <div class="notices-list">
        ${filtered.map((n) => {
          const author = store.getUser(n.postedBy);
          const batch = n.batchId === 'all' ? null : store.getBatch(n.batchId);
          const isRead = (n.readBy || []).includes(user.id);
          const canEdit = user.role === 'admin' || n.postedBy === user.id;
          return `
            <article class="notice-card ${esc(n.priority)}">
              <div class="notice-card-head">
                <div style="min-width:0;flex:1">
                  <div class="notice-title">
                    ${n.pinned ? `<span title="Pinned" style="color:var(--brand)">${icon('pin', 16)}</span>` : ''}
                    <span>${esc(n.title)}</span>
                    ${!isRead ? `<span class="badge badge-danger" style="font-size:0.65rem">NEW</span>` : ''}
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px">
                    ${priBadge(n.priority)}
                    <span class="badge badge-muted">${esc(n.category)}</span>
                    <span class="badge badge-brand">${batch ? esc(batch.name) : 'All Batches'}</span>
                  </div>
                </div>
                ${canEdit ? `
                  <div style="display:flex;gap:4px">
                    <button type="button" class="btn btn-ghost btn-icon" title="${n.pinned ? 'Unpin' : 'Pin to top'}" data-pin-notice="${esc(n.id)}">${icon('pin', 15)}</button>
                    <button type="button" class="btn btn-ghost btn-icon" title="Delete notice" data-del-notice="${esc(n.id)}">${icon('trash', 15)}</button>
                  </div>
                ` : ''}
              </div>
              <p class="notice-body">${esc(n.body)}</p>
              <div class="notice-foot">
                <span>Posted by <strong>${esc(author?.name || 'Admin')}</strong> • ${timeAgo(n.createdAt)}${n.expiresAt ? ` • Valid till ${formatDate(n.expiresAt)}` : ''}</span>
                ${!isRead ? `<button type="button" class="btn btn-soft btn-sm" data-mark-read="${esc(n.id)}">${icon('check', 13)} Acknowledge</button>` : `<span style="color:var(--success);font-weight:600;display:inline-flex;align-items:center;gap:4px">${icon('checkCircle', 13)} Read</span>`}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="card empty-state">
        <div class="empty-state-icon">${icon('megaphone', 24)}</div>
        <h3>No notices in this category</h3>
        <p>You're all caught up on institute announcements.</p>
      </div>
    `}
  `;

  container.querySelectorAll('[data-ncat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      noticeFilter.category = btn.dataset.ncat;
      renderNoticesPage(container, user, { openModal, closeModal });
    });
  });

  container.querySelector('#notice-batch-filter')?.addEventListener('change', (e) => {
    noticeFilter.batchId = e.target.value;
    renderNoticesPage(container, user, { openModal, closeModal });
  });

  container.querySelector('#btn-read-all')?.addEventListener('click', () => {
    store.markAllNoticesRead(user);
    showToast('All notices marked as read', 'success');
    renderNoticesPage(container, user, { openModal, closeModal });
  });

  container.querySelectorAll('[data-mark-read]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.markNoticeRead(btn.dataset.markRead, user.id);
      renderNoticesPage(container, user, { openModal, closeModal });
    });
  });

  container.querySelectorAll('[data-pin-notice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = store.state.notices.find((x) => x.id === btn.dataset.pinNotice);
      if (!n) return;
      store.updateNotice(n.id, { pinned: !n.pinned });
      showToast(n.pinned ? 'Notice unpinned' : 'Notice pinned to top', 'info');
      renderNoticesPage(container, user, { openModal, closeModal });
    });
  });

  container.querySelectorAll('[data-del-notice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteNotice(btn.dataset.delNotice);
      showToast('Notice removed', 'info');
      renderNoticesPage(container, user, { openModal, closeModal });
    });
  });

  container.querySelector('#btn-post-notice')?.addEventListener('click', () => {
    openPostNoticeModal(user, visibleBatches, openModal, closeModal, () => {
      renderNoticesPage(container, user, { openModal, closeModal });
    });
  });
}

export function openPostNoticeModal(user, visibleBatches, openModal, closeModal, onSuccess) {
  const defaultExp = new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  openModal({
    title: 'Post Live Announcement',
    bodyHtml: `
      <form id="post-notice-form">
        <div class="field">
          <label class="field-label" for="pn-title">Headline *</label>
          <input class="input" id="pn-title" required placeholder="e.g. Extra Maths Doubt Class Tomorrow at 4 PM" />
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="pn-category">Category</label>
            <select class="select" id="pn-category">
              ${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="pn-priority">Urgency</label>
            <select class="select" id="pn-priority">
              <option value="urgent">Urgent (Red Highlight)</option>
              <option value="important" selected>Important (Amber)</option>
              <option value="info">Info (Blue)</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="pn-batch">Target Batch</label>
            <select class="select" id="pn-batch">
              <option value="all">All Batches</option>
              ${visibleBatches.map((b) => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="pn-body">Message *</label>
          <textarea class="textarea" id="pn-body" rows="4" required placeholder="Share timings, hall number, closure reasons, or exam instructions…"></textarea>
        </div>
        <div class="form-grid-2" style="align-items:center">
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="pn-exp">Valid Until</label>
            <input class="input" type="date" id="pn-exp" value="${defaultExp}" />
          </div>
          <label class="switch" style="margin-top:20px">
            <input type="checkbox" id="pn-pin" checked />
            <span class="switch-track"></span>
            <span style="font-size:0.84rem;font-weight:600">Pin prominently on dashboards</span>
          </label>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="button" class="btn btn-primary" id="pn-submit">${icon('megaphone', 15)} Publish Live Notice</button>
    `,
    onMount: (m) => {
      m.querySelector('#pn-submit').addEventListener('click', () => {
        const title = m.querySelector('#pn-title').value.trim();
        const body = m.querySelector('#pn-body').value.trim();
        if (!title || !body) {
          showToast('Please enter both headline and message.', 'error');
          return;
        }
        const expVal = m.querySelector('#pn-exp').value;
        store.addNotice({
          title,
          body,
          category: m.querySelector('#pn-category').value,
          priority: m.querySelector('#pn-priority').value,
          batchId: m.querySelector('#pn-batch').value,
          pinned: m.querySelector('#pn-pin').checked,
          postedBy: user.id,
          expiresAt: expVal ? new Date(expVal + 'T23:59:59').toISOString() : null,
        });
        closeModal();
        showToast('Live notice published to dashboards!', 'success');
        if (onSuccess) onSuccess();
      });
    },
  });
}
