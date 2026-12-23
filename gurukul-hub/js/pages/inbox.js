// Direct "Ask Sir" Inbox — Bidirectional Student <-> Teacher messaging synced in localStorage
import { store } from '../store.js';
import { icon } from '../icons.js';
import { esc, initials, timeAgo, formatDateTime, showToast } from '../utils.js';

let activeThreadId = null;
let inboxFilter = 'all'; // 'all' | 'pending' | 'replied' | 'resolved'
let inboxSearch = '';
let mobileChatOpen = false;

export function selectThreadAndOpen(threadId) {
  activeThreadId = threadId;
  mobileChatOpen = true;
}

export function renderInboxPage(container, user, { openModal, closeModal }) {
  const isStaff = user.role === 'teacher' || user.role === 'admin';
  const allThreads = store.getVisibleThreads(user);

  let threads = allThreads.filter((t) => {
    if (inboxFilter === 'pending' && t.status !== 'pending') return false;
    if (inboxFilter === 'replied' && t.status !== 'replied') return false;
    if (inboxFilter === 'resolved' && t.status !== 'resolved') return false;
    if (inboxSearch.trim()) {
      const q = inboxSearch.toLowerCase();
      const s = store.getUser(t.studentId);
      const tc = store.getUser(t.teacherId);
      const hay = `${t.topic} ${t.subject} ${s?.name || ''} ${tc?.name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!activeThreadId || !allThreads.some((t) => t.id === activeThreadId)) {
    activeThreadId = threads[0]?.id || null;
  }
  const activeThread = allThreads.find((t) => t.id === activeThreadId) || null;
  if (activeThread) {
    store.markThreadRead(activeThread.id, user);
  }

  const assignedTeachers = store.state.users.filter(
    (u) => u.role === 'teacher' && (user.role !== 'student' || (u.batchIds || []).includes(user.batchId))
  );

  const statusBadge = (st) => {
    if (st === 'pending') return `<span class="badge badge-accent">Awaiting Reply</span>`;
    if (st === 'resolved') return `<span class="badge badge-success">Resolved</span>`;
    return `<span class="badge badge-info">Replied</span>`;
  };

  container.innerHTML = `
    <div class="inbox-layout ${mobileChatOpen && activeThread ? 'chat-open' : ''}">
      <aside class="inbox-list-pane">
        <div class="inbox-list-head">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
            <div>
              <h3 style="font-size:1rem;font-weight:800">${isStaff ? 'Student Doubts Inbox' : 'Ask Sir — Direct Messages'}</h3>
              <p style="font-size:0.74rem;color:var(--text-muted)">${allThreads.length} conversation${allThreads.length === 1 ? '' : 's'}</p>
            </div>
            ${user.role === 'student' ? `<button type="button" class="btn btn-primary btn-sm" id="btn-new-dm">${icon('plus', 14)} Ask Sir</button>` : ''}
          </div>
          <div class="input-group" style="margin-bottom:8px">
            <span class="input-icon">${icon('search', 15)}</span>
            <input type="search" class="input" id="inbox-search" style="padding-top:7px;padding-bottom:7px;font-size:0.83rem" placeholder="Search doubts or names…" value="${esc(inboxSearch)}" />
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${['all', 'pending', 'replied', 'resolved'].map((f) => `
              <button type="button" class="pill-tab ${inboxFilter === f ? 'active' : ''}" style="padding:4px 10px;font-size:0.74rem" data-inbox-filter="${f}">
                ${f[0].toUpperCase() + f.slice(1)}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="inbox-threads">
          ${threads.length ? threads.map((t) => {
            const partner = user.role === 'student' ? store.getUser(t.teacherId) : store.getUser(t.studentId);
            const batch = store.getBatch(t.batchId);
            const last = t.messages[t.messages.length - 1];
            const isUnread = user.role === 'student' ? t.unreadForStudent : t.unreadForTeacher;
            return `
              <button type="button" class="thread-item ${t.id === activeThreadId ? 'active' : ''} ${isUnread ? 'unread' : ''}" data-open-thread="${esc(t.id)}">
                <div class="avatar avatar-sm avatar-${esc(partner?.role || 'teacher')}">${esc(initials(partner?.name || 'GH'))}</div>
                <div class="thread-body">
                  <div class="thread-top">
                    <span class="thread-name">${esc(partner?.name || 'User')}</span>
                    <span class="thread-time">${timeAgo(t.updatedAt)}</span>
                  </div>
                  <div class="thread-topic">${isUnread ? '<span style="color:var(--danger);margin-right:4px">●</span>' : ''}${esc(t.topic)}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px">
                    <span class="thread-preview">${esc(last?.text || '')}</span>
                    ${t.status === 'pending' ? `<span class="badge badge-accent" style="font-size:0.65rem;padding:1px 6px">Pending</span>` : ''}
                  </div>
                  ${isStaff && batch ? `<div style="font-size:0.68rem;color:var(--text-subtle);margin-top:2px">${esc(batch.name)} • ${esc(t.subject)}</div>` : ''}
                </div>
              </button>
            `;
          }).join('') : `
            <div class="empty-state" style="padding:32px 16px">
              <div class="empty-state-icon">${icon('message', 22)}</div>
              <h3 style="font-size:0.92rem">No messages here</h3>
              <p style="font-size:0.78rem">${user.role === 'student' ? 'Click "Ask Sir" to message your subject teacher directly.' : 'No student doubts match this filter.'}</p>
            </div>
          `}
        </div>
      </aside>

      <section class="inbox-chat-pane">
        ${activeThread ? (() => {
          const student = store.getUser(activeThread.studentId);
          const teacher = store.getUser(activeThread.teacherId);
          const batch = store.getBatch(activeThread.batchId);
          const partner = user.role === 'student' ? teacher : student;
          return `
            <header class="inbox-chat-head">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <button type="button" class="btn btn-ghost btn-icon inbox-back-btn" id="inbox-back">${icon('arrowLeft', 18)}</button>
                <div class="avatar avatar-${esc(partner?.role || 'teacher')}">${esc(initials(partner?.name || 'GH'))}</div>
                <div style="min-width:0">
                  <div style="font-weight:800;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${esc(partner?.name || 'User')}
                    <span class="badge badge-muted" style="margin-left:6px">${esc(activeThread.subject)}</span>
                  </div>
                  <div style="font-size:0.75rem;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    ${esc(activeThread.topic)} ${batch ? `• ${esc(batch.name)}` : ''}
                  </div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
                ${statusBadge(activeThread.status)}
                <button type="button" class="btn btn-secondary btn-sm" id="btn-toggle-resolved">
                  ${icon('checkCircle', 14)} ${activeThread.status === 'resolved' ? 'Reopen' : 'Resolve'}
                </button>
              </div>
            </header>

            <div class="inbox-messages" id="dm-messages">
              ${activeThread.messages.map((m) => {
                const sender = store.getUser(m.senderId);
                const mine = m.senderId === user.id;
                return `
                  <div class="dm-row ${mine ? 'mine' : 'theirs'}">
                    <span class="dm-meta">${mine ? 'You' : esc(sender?.name || m.senderRole)} • ${formatDateTime(m.createdAt)}</span>
                    <div class="dm-bubble">${esc(m.text)}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <form class="ai-composer" id="dm-reply-form">
              <textarea id="dm-reply-input" rows="1" placeholder="Write your ${isStaff ? 'explanation / reply to student' : 'follow-up question to teacher'}…"></textarea>
              <button type="submit" class="btn btn-primary">${icon('send', 16)} Send</button>
            </form>
          `;
        })() : `
          <div class="empty-state" style="margin:auto">
            <div class="empty-state-icon">${icon('message', 26)}</div>
            <h3>Select a conversation</h3>
            <p>${user.role === 'student' ? 'Choose a thread or start a new direct question to your batch faculty.' : 'Choose a student doubt from the list to reply directly.'}</p>
            ${user.role === 'student' ? `<button type="button" class="btn btn-primary" id="btn-new-dm-empty">${icon('plus', 15)} Ask Sir a Question</button>` : ''}
          </div>
        `}
      </section>
    </div>
  `;

  const dmBox = container.querySelector('#dm-messages');
  if (dmBox) dmBox.scrollTop = dmBox.scrollHeight;

  // Bind filters & search
  container.querySelectorAll('[data-inbox-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      inboxFilter = btn.dataset.inboxFilter;
      renderInboxPage(container, user, { openModal, closeModal });
    });
  });
  const searchEl = container.querySelector('#inbox-search');
  searchEl?.addEventListener('input', () => {
    inboxSearch = searchEl.value;
    const pos = searchEl.selectionStart;
    renderInboxPage(container, user, { openModal, closeModal });
    const next = container.querySelector('#inbox-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });

  container.querySelectorAll('[data-open-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeThreadId = btn.dataset.openThread;
      mobileChatOpen = true;
      renderInboxPage(container, user, { openModal, closeModal });
    });
  });

  container.querySelector('#inbox-back')?.addEventListener('click', () => {
    mobileChatOpen = false;
    renderInboxPage(container, user, { openModal, closeModal });
  });

  container.querySelector('#btn-toggle-resolved')?.addEventListener('click', () => {
    if (!activeThread) return;
    store.toggleThreadResolved(activeThread.id);
    showToast('Conversation status updated', 'success');
    renderInboxPage(container, user, { openModal, closeModal });
  });

  // Reply
  const replyForm = container.querySelector('#dm-reply-form');
  const replyInput = container.querySelector('#dm-reply-input');
  const sendReply = () => {
    const text = replyInput?.value.trim();
    if (!text || !activeThread) return;
    store.replyThread(activeThread.id, user, text);
    showToast('Reply sent!', 'success');
    renderInboxPage(container, user, { openModal, closeModal });
  };
  replyInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); }
  });
  replyForm?.addEventListener('submit', (e) => { e.preventDefault(); sendReply(); });

  // New question modal
  const openNew = () => openAskSirModal(user, assignedTeachers, openModal, closeModal, (created) => {
    activeThreadId = created.id;
    mobileChatOpen = true;
    renderInboxPage(container, user, { openModal, closeModal });
  });
  container.querySelector('#btn-new-dm')?.addEventListener('click', openNew);
  container.querySelector('#btn-new-dm-empty')?.addEventListener('click', openNew);
}

export function openAskSirModal(user, assignedTeachers, openModal, closeModal, onSuccess, prefill = {}) {
  const teachers = assignedTeachers?.length
    ? assignedTeachers
    : store.state.users.filter((u) => u.role === 'teacher');

  const defaultTeacher = prefill.subject
    ? teachers.find((t) => (t.subjects || []).includes(prefill.subject)) || teachers[0]
    : teachers[0];

  openModal({
    title: 'Ask Sir — Send Direct Question',
    bodyHtml: `
      <form id="ask-sir-form">
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="as-teacher">Select Faculty</label>
            <select class="select" id="as-teacher">
              ${teachers.map((t) => `<option value="${esc(t.id)}" ${defaultTeacher?.id === t.id ? 'selected' : ''}>${esc(t.name)} (${esc((t.subjects || []).join(', '))})</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="as-subject">Subject</label>
            <select class="select" id="as-subject">
              ${['Physics', 'Chemistry', 'Mathematics', 'Biology', 'General'].map((s) => `<option value="${s}" ${prefill.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="as-topic">Question Title *</label>
          <input class="input" id="as-topic" required placeholder="e.g. Doubt in Gauss Law Q4 from DPP-06" value="${esc(prefill.topic || '')}" />
        </div>
        <div class="field">
          <label class="field-label" for="as-text">Describe Your Doubt *</label>
          <textarea class="textarea" id="as-text" rows="5" required placeholder="Explain what step you tried and where you got stuck…">${esc(prefill.text || '')}</textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="button" class="btn btn-primary" id="as-submit">${icon('send', 15)} Send to Teacher</button>
    `,
    onMount: (m) => {
      m.querySelector('#as-submit').addEventListener('click', () => {
        const teacherId = m.querySelector('#as-teacher').value;
        const subject = m.querySelector('#as-subject').value;
        const topic = m.querySelector('#as-topic').value.trim();
        const text = m.querySelector('#as-text').value.trim();
        if (!topic || !text) {
          showToast('Please enter both a question title and details.', 'error');
          return;
        }
        const created = store.createThread({ studentId: user.id, teacherId, subject, topic, text });
        closeModal();
        showToast('Your doubt has been sent to your teacher!', 'success');
        if (onSuccess) onSuccess(created);
      });
    },
  });
}
