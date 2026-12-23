// Role-Based PW-Style Dashboards: Super Admin (Owner), Teacher, and Student
// Plus strict "Pending Super Admin Approval" / "Account Blocked" gate screen.
import { store, OWNER_ADMIN_EMAIL } from '../store.js';
import { icon } from '../icons.js';
import { esc, initials, timeAgo, copyText, showToast } from '../utils.js';
import { openUploadNoteModal, openNotePreviewModal, downloadNote } from './vault.js';
import { openPostNoticeModal } from './notices.js';
import { selectThreadAndOpen } from './inbox.js';
import { renderBatchesGridHtml, openBatchClassroom } from './classroom.js';

export function renderApprovalGateScreen(container, user, { onLogout, onRefresh }) {
  const isBlocked = store.isUserBlocked(user);
  const roleLabel = user.role === 'teacher' ? 'Teacher' : 'Student';
  container.innerHTML = `
    <div class="gate-screen">
      <div class="gate-card">
        <div class="gate-icon ${isBlocked ? 'blocked' : 'pending'}">
          ${icon(isBlocked ? 'lock' : 'clock', 32)}
        </div>
        <h2 style="font-size:1.45rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:8px">
          ${isBlocked ? 'Account Access Blocked' : 'Pending Super Admin Approval'}
        </h2>
        <p style="font-size:0.9rem;color:var(--text-secondary);line-height:1.58;margin-bottom:18px">
          ${isBlocked
            ? `Your ${esc(roleLabel)} account (<strong>${esc(user.email)}</strong>) has been blocked by the Super Admin. You cannot access any batch data right now. Please contact the institute owner.`
            : `Thank you for registering as a Teacher, <strong>${esc(user.name)}</strong>! For institute security, the Super Admin (<code class="inline-code">${esc(OWNER_ADMIN_EMAIL)}</code>) must approve your account and assign your batches before you can view or upload content.`}
        </p>
        <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:12px;padding:12px 14px;font-size:0.8rem;color:var(--text-muted);text-align:left;margin-bottom:20px;display:grid;gap:4px">
          <div><strong>Account:</strong> ${esc(user.email)}</div>
          <div><strong>Role:</strong> ${esc(roleLabel)}</div>
          <div><strong>Status:</strong> <span class="badge ${isBlocked ? 'badge-danger' : 'badge-accent'}">${isBlocked ? 'Blocked' : 'Awaiting Approval'}</span></div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn btn-primary" id="gate-refresh">${icon('refresh', 15)} Check Status</button>
          <button type="button" class="btn btn-secondary" id="gate-logout">${icon('logout', 15)} Sign Out</button>
        </div>
      </div>
    </div>
  `;
  container.querySelector('#gate-refresh')?.addEventListener('click', () => {
    showToast(isBlocked ? 'Still blocked — contact the Super Admin.' : 'Still pending Super Admin approval.', 'info');
    if (onRefresh) onRefresh();
  });
  container.querySelector('#gate-logout')?.addEventListener('click', onLogout);
}

export function renderDashboardPage(container, user, ctx) {
  if (user.role === 'admin') return renderAdminDashboard(container, user, ctx);
  if (user.role === 'teacher') return renderTeacherDashboard(container, user, ctx);
  return renderStudentDashboard(container, user, ctx);
}

/* ============================================================================
   1. SUPER ADMIN (OWNER) DASHBOARD
   ============================================================================ */
function renderAdminDashboard(container, user, { navigate, openModal, closeModal, rerender }) {
  const { batches, users, notes, notices, threads, activities, settings } = store.state;
  const students = users.filter((u) => u.role === 'student');
  const teachers = users.filter((u) => u.role === 'teacher');
  const pendingTeachers = teachers.filter((t) => store.isTeacherPending(t));
  const activeBatches = batches.filter((b) => b.active !== false);
  const maxEnroll = Math.max(1, ...batches.map((b) => students.filter((s) => s.batchId === b.id).length));

  container.innerHTML = `
    <div class="hero-banner">
      <div>
        <h2>Welcome, ${esc(user.name)}</h2>
        <p>${esc(settings.instituteName)} • Session ${esc(settings.session)} — Full Super Admin control over faculty approvals, batch access codes, students, and content moderation.</p>
        <div class="hero-chips">
          <span class="hero-chip">${icon('shield', 14)} Owner • ${esc(user.email)}</span>
          <span class="hero-chip">${icon('layers', 14)} ${activeBatches.length} Active Batches</span>
          <span class="hero-chip">${icon('fileText', 14)} ${notes.length} Vault Items</span>
        </div>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn btn-hero-light" id="adm-post-notice">${icon('megaphone', 15)} Post Notice</button>
        <button type="button" class="btn btn-hero-glass" id="adm-upload-note">${icon('upload', 15)} Upload Content</button>
      </div>
    </div>

    ${pendingTeachers.length ? `
      <div class="live-notice-highlight important" style="margin-bottom:18px">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
            <span class="live-dot important"></span>
            <span style="font-size:0.74rem;font-weight:800;text-transform:uppercase;color:var(--warning)">Action Required</span>
          </div>
          <div style="font-size:0.98rem;font-weight:800">${pendingTeachers.length} Teacher Approval${pendingTeachers.length === 1 ? '' : 's'} Pending</div>
          <div style="font-size:0.84rem;color:var(--text-secondary)">${esc(pendingTeachers.map((t) => t.name).join(', '))} cannot access any batch data until you approve them.</div>
        </div>
        <button type="button" class="btn btn-accent btn-sm" data-nav="teachers">Review Now</button>
      </div>
    ` : ''}

    <div class="stats-grid">
      <div class="stat-card">
        <div>
          <div class="stat-label">Total Students</div>
          <div class="stat-value">${students.length}</div>
          <div class="stat-meta">${students.filter((s) => !store.isUserBlocked(s)).length} active</div>
        </div>
        <div class="stat-icon indigo">${icon('graduation', 22)}</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Total Teachers</div>
          <div class="stat-value">${teachers.length}</div>
          <div class="stat-meta">${teachers.filter((t) => store.isUserApprovedAndActive(t)).length} approved faculty</div>
        </div>
        <div class="stat-icon amber">${icon('briefcase', 22)}</div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Active Batches</div>
          <div class="stat-value">${activeBatches.length}</div>
          <div class="stat-meta">${notes.length} notes, DPPs &amp; PYQs</div>
        </div>
        <div class="stat-icon emerald">${icon('layers', 22)}</div>
      </div>
      <div class="stat-card" style="${pendingTeachers.length ? 'border-color:var(--warning-border);background:var(--warning-soft)' : ''}">
        <div>
          <div class="stat-label">Pending Teacher Approvals</div>
          <div class="stat-value" style="${pendingTeachers.length ? 'color:var(--warning)' : ''}">${pendingTeachers.length}</div>
          <div class="stat-meta">${threads.filter((t) => t.status === 'pending').length} open Ask Sir doubts</div>
        </div>
        <div class="stat-icon rose">${icon('clock', 22)}</div>
      </div>
    </div>

    <div class="dash-grid-3">
      <button type="button" class="quick-action-card" data-nav="teachers">
        <div class="stat-icon amber">${icon('briefcase', 20)}</div>
        <div>
          <h3>Teacher Management</h3>
          <p>Approve, block, assign batches &amp; toggle upload/notice rights.</p>
        </div>
      </button>
      <button type="button" class="quick-action-card" data-nav="batches">
        <div class="stat-icon indigo">${icon('key', 20)}</div>
        <div>
          <h3>Batches &amp; Access Codes</h3>
          <p>Create batches, edit schedules &amp; update access codes anytime.</p>
        </div>
      </button>
      <button type="button" class="quick-action-card" data-nav="moderate">
        <div class="stat-icon rose">${icon('shield', 20)}</div>
        <div>
          <h3>Content Moderation</h3>
          <p>Edit or delete any Note, DPP, PYQ, or Notice from any teacher.</p>
        </div>
      </button>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${icon('layers', 18)} Batch Enrollment &amp; Access Codes</div>
            <div class="card-sub">Live snapshot across all batches</div>
          </div>
          <button type="button" class="btn btn-soft btn-sm" data-nav="batches">Manage</button>
        </div>
        <div class="chart-bars">
          ${batches.map((b) => {
            const count = students.filter((s) => s.batchId === b.id).length;
            const nCount = notes.filter((n) => n.batchId === b.id).length;
            const pct = Math.max(12, Math.round((count / maxEnroll) * 100));
            return `
              <div>
                <div class="chart-row-head">
                  <span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span>${esc(b.name)}</span>
                    <button type="button" class="code-chip" data-copy-code="${esc(b.code)}" title="Copy code">${esc(b.code)} ${icon('copy', 11)}</button>
                  </span>
                  <span style="color:var(--text-muted)">${count} students • ${nCount} items</span>
                </div>
                <div class="chart-track"><div class="chart-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${icon('clock', 18)} Recent Activity</div>
            <div class="card-sub">Latest campus events</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="notices">Notices</button>
        </div>
        ${activities.slice(0, 6).map((a) => `
          <div class="list-item">
            <div style="display:flex;align-items:flex-start;gap:10px">
              <span class="badge ${a.type === 'notice' ? 'badge-danger' : a.type === 'vault' ? 'badge-brand' : 'badge-accent'}" style="padding:5px">
                ${icon(a.type === 'notice' ? 'megaphone' : a.type === 'vault' ? 'fileText' : 'users', 13)}
              </span>
              <div>
                <div style="font-size:0.84rem;color:var(--text-secondary);font-weight:500">${esc(a.text)}</div>
                <div style="font-size:0.72rem;color:var(--text-subtle);margin-top:2px">${timeAgo(a.time)}</div>
              </div>
            </div>
          </div>
        `).join('') || `<p style="color:var(--text-muted);font-size:0.85rem">No recent activity yet.</p>`}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  container.querySelectorAll('[data-copy-code]').forEach((el) => el.addEventListener('click', () => copyText(el.dataset.copyCode, `Copied ${el.dataset.copyCode}`)));
  container.querySelector('#adm-post-notice')?.addEventListener('click', () => openPostNoticeModal(user, batches, openModal, closeModal, rerender));
  container.querySelector('#adm-upload-note')?.addEventListener('click', () => openUploadNoteModal(user, batches, openModal, closeModal, rerender));
}

/* ============================================================================
   2. TEACHER DASHBOARD (Approved Teachers Only — Scoped to Assigned Batches)
   ============================================================================ */
function renderTeacherDashboard(container, user, { navigate, openModal, closeModal, rerender }) {
  const myBatches = store.getVisibleBatches(user);
  const myNotes = store.getVisibleNotes(user);
  const myThreads = store.getVisibleThreads(user);
  const pendingThreads = myThreads.filter((t) => t.status === 'pending' || t.unreadForTeacher);
  const canUpload = store.canUserUpload(user);
  const canNotice = store.canUserPostNotices(user);
  const myStudentCount = store.state.users.filter((u) => u.role === 'student' && (user.batchIds || []).includes(u.batchId)).length;

  container.innerHTML = `
    <div class="hero-banner">
      <div>
        <h2>Hello, ${esc(user.name)}</h2>
        <p>${esc((user.subjects || ['Faculty']).join(', '))} Faculty • ${esc(user.experience || 'Gurukul Hub')} — Manage your assigned batches cleanly.</p>
        <div class="hero-chips">
          <span class="hero-chip">${icon('checkCircle', 14)} Approved Teacher</span>
          <span class="hero-chip">${icon('layers', 14)} ${myBatches.length} Assigned Batches</span>
          <span class="hero-chip">${icon('graduation', 14)} ${myStudentCount} Students</span>
        </div>
      </div>
      <div class="hero-actions">
        ${canUpload ? `<button type="button" class="btn btn-hero-light" id="t-upload-note">${icon('upload', 15)} Upload Note / DPP</button>` : `<span class="hero-chip">${icon('lock', 13)} Upload Disabled</span>`}
        ${canNotice ? `<button type="button" class="btn btn-hero-glass" id="t-post-notice">${icon('megaphone', 15)} Post Notice</button>` : `<span class="hero-chip">${icon('lock', 13)} Notices Disabled</span>`}
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div><div class="stat-label">Assigned Batches</div><div class="stat-value">${myBatches.length}</div><div class="stat-meta">${myStudentCount} total students</div></div>
        <div class="stat-icon indigo">${icon('layers', 22)}</div>
      </div>
      <div class="stat-card">
        <div><div class="stat-label">Pending Ask Sir Doubts</div><div class="stat-value">${pendingThreads.length}</div><div class="stat-meta">${myThreads.length} total threads</div></div>
        <div class="stat-icon rose">${icon('message', 22)}</div>
      </div>
      <div class="stat-card">
        <div><div class="stat-label">Notes, DPPs &amp; PYQs</div><div class="stat-value">${myNotes.length}</div><div class="stat-meta">${myNotes.reduce((a, n) => a + (n.downloads || 0), 0)} downloads</div></div>
        <div class="stat-icon emerald">${icon('vault', 22)}</div>
      </div>
      <div class="stat-card">
        <div><div class="stat-label">Permissions</div><div class="stat-value" style="font-size:1.05rem;line-height:1.6">${canUpload ? '✓ Upload' : '✗ Upload'} • ${canNotice ? '✓ Notices' : '✗ Notices'}</div><div class="stat-meta">Controlled by Super Admin</div></div>
        <div class="stat-icon amber">${icon('shield', 22)}</div>
      </div>
    </div>

    <div class="section-header" style="margin-top:6px">
      <div><h2>My Assigned Batches</h2><p>Tap <strong>Study</strong> to open Subjects, Schedule, Notices &amp; Ask Sir.</p></div>
    </div>
    ${renderBatchesGridHtml(myBatches, { showCode: true })}

    <div class="card" style="margin-top:20px">
      <div class="card-header">
        <div>
          <div class="card-title">${icon('message', 18)} Pending Student Questions</div>
          <div class="card-sub">Reply directly to doubts in your assigned batches</div>
        </div>
        <button type="button" class="btn btn-soft btn-sm" data-nav="inbox">Open Inbox</button>
      </div>
      ${pendingThreads.length ? pendingThreads.slice(0, 5).map((t) => {
        const s = store.getUser(t.studentId);
        const b = store.getBatch(t.batchId);
        return `
          <div class="list-item">
            <div style="display:flex;gap:10px;min-width:0;flex:1">
              <div class="avatar avatar-sm avatar-student">${esc(initials(s?.name || 'ST'))}</div>
              <div style="min-width:0">
                <div style="font-weight:700;font-size:0.88rem">${esc(s?.name || 'Student')} <span class="badge badge-muted">${esc(b?.code || '')}</span></div>
                <div style="font-size:0.82rem;color:var(--brand);font-weight:600">${esc(t.topic)}</div>
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-reply-thread="${esc(t.id)}">Reply</button>
          </div>
        `;
      }).join('') : `<p style="color:var(--text-muted);font-size:0.86rem">No pending doubts right now — great job!</p>`}
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  container.querySelectorAll('[data-study-batch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openBatchClassroom(btn.dataset.studyBatch, 'subjects', null);
      navigate('classroom');
    });
  });
  container.querySelectorAll('[data-reply-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectThreadAndOpen(btn.dataset.replyThread);
      navigate('inbox');
    });
  });
  container.querySelector('#t-upload-note')?.addEventListener('click', () => openUploadNoteModal(user, myBatches, openModal, closeModal, rerender));
  container.querySelector('#t-post-notice')?.addEventListener('click', () => openPostNoticeModal(user, myBatches, openModal, closeModal, rerender));
}

/* ============================================================================
   3. STUDENT DASHBOARD — PW-Style Batch Home
   ============================================================================ */
function renderStudentDashboard(container, user, { navigate, openModal, closeModal, rerender }) {
  const myBatches = store.getVisibleBatches(user);
  const batch = myBatches[0] || null;
  const myNotes = store.getVisibleNotes(user);
  const myNotices = store.getVisibleNotices(user);
  const highlightedNotices = myNotices.filter((n) => n.pinned || n.priority === 'urgent').slice(0, 2);
  const myThreads = store.getVisibleThreads(user);

  container.innerHTML = `
    <div class="hero-banner">
      <div>
        <h2>Welcome back, ${esc(user.name.split(' ')[0])}!</h2>
        <p>${batch ? `Keep pushing forward in <strong>${esc(batch.name)}</strong>. Open your classroom for Subjects, Notes, DPPs, PYQs &amp; Live Schedule.` : 'Your coaching hub is ready.'}</p>
        <div class="hero-chips">
          <span class="hero-chip">${icon('graduation', 14)} ${esc(user.rollNo || 'Student')}</span>
          ${batch ? `<span class="hero-chip">${icon('key', 14)} ${esc(batch.code)}</span>` : ''}
        </div>
      </div>
      <div class="hero-actions">
        ${batch ? `<button type="button" class="btn btn-hero-light" data-study-batch="${esc(batch.id)}">${icon('bookOpen', 15)} Study Now</button>` : ''}
        <button type="button" class="btn btn-hero-glass" data-nav="ai">${icon('sparkles', 15)} AI Doubts</button>
      </div>
    </div>

    ${highlightedNotices.length ? `
      <section aria-label="Live Notices" style="margin-bottom:18px">
        ${highlightedNotices.map((n) => {
          const isRead = (n.readBy || []).includes(user.id);
          return `
            <div class="live-notice-highlight ${esc(n.priority)}">
              <div style="min-width:0;flex:1">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                  <span class="live-dot ${esc(n.priority)}"></span>
                  <span style="font-size:0.72rem;font-weight:800;text-transform:uppercase;color:${n.priority === 'urgent' ? 'var(--danger)' : 'var(--warning)'}">LIVE ${esc(n.category)}</span>
                  <span style="font-size:0.74rem;color:var(--text-muted)">${timeAgo(n.createdAt)}</span>
                </div>
                <div style="font-size:0.98rem;font-weight:800;margin-bottom:2px">${esc(n.title)}</div>
                <div style="font-size:0.84rem;color:var(--text-secondary)">${esc(n.body)}</div>
              </div>
              ${!isRead ? `<button type="button" class="btn btn-secondary btn-sm" data-ack-notice="${esc(n.id)}">${icon('check', 13)} Got it</button>` : `<span class="badge badge-success">Read</span>`}
            </div>
          `;
        }).join('')}
      </section>
    ` : ''}

    <div class="section-header">
      <div><h2>My Batch</h2><p>Tap <strong>Study</strong> to open Subjects → Notes, DPPs &amp; PYQs.</p></div>
      <button type="button" class="btn btn-soft btn-sm" data-nav="classroom">All Batches</button>
    </div>
    ${renderBatchesGridHtml(myBatches, { showCode: false })}

    <div class="dash-grid-3" style="margin-top:20px">
      <button type="button" class="quick-action-card" data-nav="ai">
        <div class="stat-icon amber">${icon('sparkles', 20)}</div>
        <div><h3>24/7 AI Doubt Solver</h3><p>Instant step-by-step solutions for formulas &amp; numericals.</p></div>
      </button>
      <button type="button" class="quick-action-card" data-nav="inbox">
        <div class="stat-icon emerald">${icon('message', 20)}</div>
        <div><h3>Ask Sir Inbox</h3><p>${myThreads.filter((t) => t.unreadForStudent).length} unread replies from faculty.</p></div>
      </button>
      <button type="button" class="quick-action-card" data-nav="notices">
        <div class="stat-icon rose">${icon('megaphone', 20)}</div>
        <div><h3>Notice Board</h3><p>${store.getUnreadNoticeCount(user)} unread coaching updates.</p></div>
      </button>
    </div>

    <div class="card">
      <div class="card-header">
        <div><div class="card-title">${icon('fileText', 18)} Recently Added Content</div><div class="card-sub">Latest Notes, DPPs &amp; PYQs in your batch</div></div>
        <button type="button" class="btn btn-soft btn-sm" data-nav="vault">Open Vault</button>
      </div>
      ${myNotes.length ? myNotes.slice(0, 4).map((n) => `
        <div class="list-item">
          <div style="min-width:0;flex:1">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:3px">
              <span class="badge ${n.type === 'PYQ Paper' ? 'badge-accent' : n.type === 'DPP' ? 'badge-info' : 'badge-brand'}">${esc(n.type)}</span>
              <span class="badge badge-muted">${esc(n.subject)}</span>
            </div>
            <div style="font-weight:700;font-size:0.9rem">${esc(n.title)}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">${esc(n.fileSize || 'PDF')} • ${timeAgo(n.createdAt)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0">
            <button type="button" class="btn btn-secondary btn-sm" data-st-preview="${esc(n.id)}" title="Preview">${icon('eye', 14)}</button>
            <button type="button" class="btn btn-primary btn-sm" data-st-dl="${esc(n.id)}" title="Download">${icon('download', 14)}</button>
          </div>
        </div>
      `).join('') : `<p style="color:var(--text-muted);font-size:0.86rem">No notes uploaded yet for your batch.</p>`}
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => el.addEventListener('click', () => navigate(el.dataset.nav)));
  container.querySelectorAll('[data-study-batch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openBatchClassroom(btn.dataset.studyBatch, 'subjects', null);
      navigate('classroom');
    });
  });
  container.querySelectorAll('[data-ack-notice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.markNoticeRead(btn.dataset.ackNotice, user.id);
      showToast('Notice acknowledged', 'success');
      rerender();
    });
  });
  container.querySelectorAll('[data-st-preview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.stPreview);
      if (note) openNotePreviewModal(note, openModal, closeModal, rerender);
    });
  });
  container.querySelectorAll('[data-st-dl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.stDl);
      if (note) { downloadNote(note); rerender(); }
    });
  });
}
