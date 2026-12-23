// PW-Style Structured Batch Classroom (Subjects → Notes/DPPs/PYQs, Schedule, Notices, Ask Sir)
import { store } from '../store.js';
import { icon } from '../icons.js';
import { esc, initials, timeAgo, formatDate, showToast } from '../utils.js';
import { openNotePreviewModal, downloadNote, openUploadNoteModal } from './vault.js';
import { openPostNoticeModal } from './notices.js';
import { openAskSirModal, selectThreadAndOpen } from './inbox.js';

let selectedBatchId = null;
let classroomTab = 'subjects'; // 'subjects' | 'schedule' | 'notices' | 'doubts'
let selectedSubject = null;
let subjectContentFilter = 'all'; // 'all' | 'Notes' | 'DPP' | 'PYQ'

export function openBatchClassroom(batchId, tab = 'subjects', subject = null) {
  selectedBatchId = batchId;
  classroomTab = tab;
  selectedSubject = subject;
  subjectContentFilter = 'all';
}

export function getBatchBannerClass(batch, idx = 0) {
  if (batch?.theme) return `pw-grad-${batch.theme}`;
  const low = String(batch?.name || batch?.code || '').toLowerCase();
  if (low.includes('neet') || low.includes('bio')) return 'pw-grad-emerald';
  if (low.includes('drop') || low.includes('achiev')) return 'pw-grad-amber';
  if (low.includes('found') || low.includes('10')) return 'pw-grad-sky';
  const list = ['pw-grad-indigo', 'pw-grad-violet', 'pw-grad-emerald', 'pw-grad-amber'];
  return list[idx % list.length];
}

export function renderBatchesGridHtml(batches, { showCode = false } = {}) {
  const { users, notes } = store.state;
  if (!batches.length) {
    return `<div class="card empty-state"><div class="empty-state-icon">${icon('layers', 24)}</div><h3>No batches assigned yet</h3><p>Once a batch is assigned to your account, it will appear here.</p></div>`;
  }
  return `
    <div class="pw-batch-grid">
      ${batches.map((b, idx) => {
        const teachers = users.filter((u) => u.role === 'teacher' && u.status !== 'blocked' && u.status !== 'suspended' && (u.batchIds || []).includes(b.id));
        const noteCount = notes.filter((n) => n.batchId === b.id).length;
        const examLabel = b.stream || b.classLevel || 'Competitive';
        return `
          <article class="pw-batch-card">
            <div class="pw-batch-banner ${getBatchBannerClass(b, idx)}">
              <div class="pw-batch-banner-top">
                <span class="pw-exam-pill">${esc(examLabel)}</span>
                <span class="pw-code-pill">${esc(b.code)}</span>
              </div>
              <h3 class="pw-batch-title">${esc(b.name)}</h3>
              <div class="pw-batch-sub">${esc(b.classLevel || '')}${b.schedule ? ` • ${esc(b.schedule)}` : ''}</div>
            </div>
            <div class="pw-batch-body">
              <div class="pw-batch-meta-row">
                <div class="pw-teacher-avatars">
                  ${teachers.slice(0, 3).map((t) => `<span class="avatar avatar-sm avatar-teacher" title="${esc(t.name)}">${esc(initials(t.name))}</span>`).join('') || `<span class="badge badge-muted">Faculty TBA</span>`}
                </div>
                <div class="pw-teacher-names">
                  ${teachers.length ? esc(teachers.map((t) => t.name.replace(/^(Dr\.|Prof\.)\s*/i, '')).slice(0, 2).join(', ')) + (teachers.length > 2 ? ` +${teachers.length - 2}` : '') : 'Faculty assigned soon'}
                </div>
              </div>
              <div class="pw-batch-stats">
                <span>${icon('bookOpen', 13)} ${(b.subjects || []).length} Subjects</span>
                <span>${icon('fileText', 13)} ${noteCount} Resources</span>
                ${showCode ? `<span>${icon('users', 13)} ${users.filter((u) => u.role === 'student' && u.batchId === b.id).length} Students</span>` : `<span>${icon('clock', 13)} ${esc(b.room || 'Live')}</span>`}
              </div>
              <button type="button" class="btn btn-primary btn-block pw-study-btn" data-study-batch="${esc(b.id)}">
                ${icon('bookOpen', 16)} Study
              </button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

export function renderBatchesExplorerPage(container, user, ctx) {
  const visibleBatches = store.getVisibleBatches(user);

  // If a batch is selected for classroom view, render the structured PW Classroom
  if (selectedBatchId && visibleBatches.some((b) => b.id === selectedBatchId)) {
    const batch = store.getBatch(selectedBatchId);
    return renderBatchClassroom(container, user, batch, ctx);
  }

  // If student has strictly 1 batch, default to listing cleanly with Study CTA (matches PW UX)
  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>${user.role === 'student' ? 'My Batch' : 'My Batches'}</h2>
        <p>${user.role === 'student'
          ? 'Open your classroom to access Subjects, Notes, DPPs, PYQs, Schedule, Notices, and Ask Sir.'
          : 'Select a batch to manage subjects, upload Notes/DPPs/PYQs, update schedules, or post notices.'}</p>
      </div>
      ${user.role === 'admin' ? `<button type="button" class="btn btn-primary btn-sm" id="btn-goto-manage-batches">${icon('settings', 14)} Manage Batches</button>` : ''}
    </div>
    ${renderBatchesGridHtml(visibleBatches, { showCode: user.role !== 'student' })}
  `;

  container.querySelector('#btn-goto-manage-batches')?.addEventListener('click', () => ctx.navigate('batches'));
  container.querySelectorAll('[data-study-batch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openBatchClassroom(btn.dataset.studyBatch, 'subjects', null);
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
}

function subjectColor(subj = '') {
  const s = subj.toLowerCase();
  if (s.includes('phys')) return { bg: '#eef2ff', fg: '#4f46e5', border: '#c7d2fe', icon: 'zap' };
  if (s.includes('chem')) return { bg: '#fef3c7', fg: '#b45309', border: '#fde68a', icon: 'layers' };
  if (s.includes('math')) return { bg: '#f0f9ff', fg: '#0284c7', border: '#bae6fd', icon: 'award' };
  if (s.includes('bio')) return { bg: '#ecfdf5', fg: '#059669', border: '#a7f3d0', icon: 'bookOpen' };
  return { bg: '#f1f5f9', fg: '#334155', border: '#cbd5e1', icon: 'bookOpen' };
}

function matchesContentType(noteType = '', filter = 'all') {
  if (filter === 'all') return true;
  const low = noteType.toLowerCase();
  if (filter === 'Notes') return low.includes('note') || low.includes('formula') || low.includes('handout');
  if (filter === 'DPP') return low.includes('dpp');
  if (filter === 'PYQ') return low.includes('pyq');
  return true;
}

function renderBatchClassroom(container, user, batch, ctx) {
  const { navigate, openModal, closeModal, rerender } = ctx;
  const canUpload = store.canUserUpload(user);
  const canNotice = store.canUserPostNotices(user);
  const batchNotes = store.state.notes.filter((n) => n.batchId === batch.id);
  const batchNotices = store.state.notices
    .filter((n) => n.batchId === 'all' || n.batchId === batch.id)
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.createdAt) - new Date(a.createdAt));
  const batchThreads = store.getVisibleThreads(user).filter((t) => t.batchId === batch.id || !t.batchId);
  const batchTeachers = store.state.users.filter((u) => u.role === 'teacher' && u.status !== 'blocked' && (u.batchIds || []).includes(batch.id));
  const subjects = batch.subjects?.length ? batch.subjects : ['Physics', 'Chemistry', 'Mathematics'];
  const scheduleItems = batch.scheduleItems?.length
    ? batch.scheduleItems
    : [
        { id: 'def_1', day: 'Mon / Wed / Fri', time: '07:00 AM – 08:30 AM', subject: subjects[0] || 'Physics', topic: 'Core Concept Lecture + PYQ Drill', teacher: batchTeachers[0]?.name || 'Batch Faculty' },
        { id: 'def_2', day: 'Tue / Thu / Sat', time: '07:00 AM – 08:30 AM', subject: subjects[1] || subjects[0] || 'Chemistry', topic: 'NCERT Deep-Dive & Mechanism Practice', teacher: batchTeachers[1]?.name || 'Batch Faculty' },
        { id: 'def_3', day: 'Daily Evening', time: '05:00 PM – 06:00 PM', subject: subjects[2] || subjects[0] || 'Mathematics', topic: 'DPP Discussion & Doubt Clinic', teacher: batchTeachers[2]?.name || 'Batch Faculty' },
      ];

  let tabContentHtml = '';

  if (classroomTab === 'subjects') {
    if (!selectedSubject) {
      tabContentHtml = `
        <div class="pw-section-intro">
          <div>
            <h3>Subjects — All Content</h3>
            <p>Tap a subject to open organized Notes, DPPs, and PYQ Papers.</p>
          </div>
          ${canUpload ? `<button type="button" class="btn btn-primary btn-sm" id="cr-upload-btn">${icon('upload', 14)} Upload Content</button>` : ''}
        </div>
        <div class="pw-subject-grid">
          ${subjects.map((subj) => {
            const c = subjectColor(subj);
            const sNotes = batchNotes.filter((n) => n.subject === subj);
            const notesCnt = sNotes.filter((n) => matchesContentType(n.type, 'Notes')).length;
            const dppCnt = sNotes.filter((n) => matchesContentType(n.type, 'DPP')).length;
            const pyqCnt = sNotes.filter((n) => matchesContentType(n.type, 'PYQ')).length;
            return `
              <button type="button" class="pw-subject-card" data-open-subject="${esc(subj)}">
                <div class="pw-subject-icon" style="background:${c.bg};color:${c.fg};border:1px solid ${c.border}">${icon(c.icon, 24)}</div>
                <div style="flex:1;min-width:0;text-align:left">
                  <div class="pw-subject-name">${esc(subj)}</div>
                  <div class="pw-subject-counts">${notesCnt} Notes • ${dppCnt} DPPs • ${pyqCnt} PYQs</div>
                </div>
                <span style="color:var(--text-subtle)">${icon('chevronRight', 18)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const sNotes = batchNotes.filter((n) => n.subject === selectedSubject && matchesContentType(n.type, subjectContentFilter));
      tabContentHtml = `
        <div class="pw-section-intro">
          <div style="display:flex;align-items:center;gap:10px">
            <button type="button" class="btn btn-secondary btn-sm" id="cr-back-subjects">${icon('arrowLeft', 14)} Subjects</button>
            <div>
              <h3>${esc(selectedSubject)}</h3>
              <p>${esc(batch.name)} • Notes, DPPs &amp; PYQs</p>
            </div>
          </div>
          ${canUpload ? `<button type="button" class="btn btn-primary btn-sm" id="cr-upload-btn">${icon('upload', 14)} Upload ${esc(selectedSubject)}</button>` : ''}
        </div>

        <div class="pw-subtabs">
          ${[['all', 'All'], ['Notes', 'Notes'], ['DPP', 'DPPs'], ['PYQ', 'PYQs']].map(([key, label]) => {
            const cnt = batchNotes.filter((n) => n.subject === selectedSubject && matchesContentType(n.type, key)).length;
            return `<button type="button" class="pw-subtab ${subjectContentFilter === key ? 'active' : ''}" data-cr-filter="${key}">${label} (${cnt})</button>`;
          }).join('')}
        </div>

        ${sNotes.length ? `
          <div class="pw-resource-list">
            ${sNotes.map((n) => {
              const author = store.getUser(n.uploadedBy);
              const allowDel = user.role === 'admin' || (canUpload && n.uploadedBy === user.id);
              return `
                <article class="pw-resource-row">
                  <div class="pw-res-icon">${icon('fileText', 20)}</div>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:3px">
                      <span class="badge ${n.type === 'PYQ Paper' ? 'badge-accent' : n.type === 'DPP' ? 'badge-info' : 'badge-brand'}">${esc(n.type)}</span>
                      ${n.chapter ? `<span class="badge badge-muted">${esc(n.chapter)}</span>` : ''}
                      ${n.year ? `<span class="badge badge-muted">${esc(n.year)}</span>` : ''}
                    </div>
                    <div class="pw-res-title">${esc(n.title)}</div>
                    <div class="pw-res-meta">${esc(author?.name || 'Faculty')} • ${esc(n.fileSize || 'PDF')} • ${timeAgo(n.createdAt)} • ${n.downloads || 0} downloads</div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;flex-shrink:0">
                    <button type="button" class="btn btn-soft btn-sm" data-cr-preview="${esc(n.id)}">${icon('eye', 14)} Preview</button>
                    <button type="button" class="btn btn-primary btn-sm" data-cr-dl="${esc(n.id)}">${icon('download', 14)} PDF</button>
                    ${allowDel ? `<button type="button" class="btn btn-ghost btn-icon" data-cr-del="${esc(n.id)}" title="Delete">${icon('trash', 15)}</button>` : ''}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="card empty-state">
            <div class="empty-state-icon">${icon('vault', 24)}</div>
            <h3>No ${subjectContentFilter === 'all' ? 'content' : subjectContentFilter} uploaded yet</h3>
            <p>Materials uploaded for ${esc(selectedSubject)} in ${esc(batch.code)} will appear here live.</p>
          </div>
        `}
      `;
    }
  } else if (classroomTab === 'schedule') {
    tabContentHtml = `
      <div class="pw-section-intro">
        <div>
          <h3>Live &amp; Upcoming Class Schedule</h3>
          <p>${esc(batch.schedule || 'Regular Batch Timings')} • ${esc(batch.room || 'Classroom')}</p>
        </div>
        ${(user.role === 'admin' || (user.role === 'teacher' && canUpload)) ? `<button type="button" class="btn btn-primary btn-sm" id="cr-add-sched">${icon('plus', 14)} Add Class Slot</button>` : ''}
      </div>
      <div class="pw-schedule-list">
        ${scheduleItems.map((item, idx) => `
          <div class="pw-schedule-card">
            <div class="pw-sched-badge">${idx === 0 ? '<span class="live-dot info"></span> LIVE / NEXT' : esc(item.day)}</div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
                <span class="badge badge-brand">${esc(item.subject)}</span>
                <span style="font-size:0.78rem;color:var(--text-muted);font-weight:600">${icon('clock', 13)} ${esc(item.time)}</span>
              </div>
              <div style="font-weight:700;font-size:0.95rem;color:var(--text)">${esc(item.topic)}</div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px">${esc(item.day)} • ${esc(item.teacher || 'Faculty')}</div>
            </div>
            ${user.role === 'admin' && batch.scheduleItems?.length ? `<button type="button" class="btn btn-ghost btn-icon" data-del-sched="${esc(item.id)}" title="Remove slot">${icon('trash', 15)}</button>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  } else if (classroomTab === 'notices') {
    tabContentHtml = `
      <div class="pw-section-intro">
        <div>
          <h3>Batch Announcements &amp; Notices</h3>
          <p>Instant updates for ${esc(batch.name)} and institute-wide alerts.</p>
        </div>
        ${canNotice ? `<button type="button" class="btn btn-primary btn-sm" id="cr-post-notice">${icon('megaphone', 14)} Post Notice</button>` : ''}
      </div>
      ${batchNotices.length ? `
        <div class="notices-list">
          ${batchNotices.map((n) => `
            <article class="notice-card ${esc(n.priority)}">
              <div class="notice-card-head">
                <div class="notice-title">
                  ${n.pinned ? icon('pin', 15) : ''}
                  <span>${esc(n.title)}</span>
                </div>
                <span class="badge ${n.priority === 'urgent' ? 'badge-danger' : n.priority === 'important' ? 'badge-accent' : 'badge-info'}">${esc(n.category)}</span>
              </div>
              <p class="notice-body">${esc(n.body)}</p>
              <div class="notice-foot">
                <span>${timeAgo(n.createdAt)}${n.expiresAt ? ` • Valid till ${formatDate(n.expiresAt)}` : ''}</span>
                <span class="badge badge-muted">${n.batchId === 'all' ? 'All Batches' : esc(batch.code)}</span>
              </div>
            </article>
          `).join('')}
        </div>
      ` : `<div class="card empty-state"><h3>No notices for this batch yet</h3></div>`}
    `;
  } else {
    tabContentHtml = `
      <div class="pw-section-intro">
        <div>
          <h3>Ask Sir — Batch Doubt Box</h3>
          <p>Direct questions between students and faculty for ${esc(batch.name)}.</p>
        </div>
        ${user.role === 'student' ? `<button type="button" class="btn btn-primary btn-sm" id="cr-ask-sir">${icon('plus', 14)} Ask Sir</button>` : `<button type="button" class="btn btn-soft btn-sm" id="cr-open-inbox">${icon('message', 14)} Open Full Inbox</button>`}
      </div>
      ${batchThreads.length ? `
        <div class="card">
          ${batchThreads.slice(0, 6).map((t) => {
            const partner = user.role === 'student' ? store.getUser(t.teacherId) : store.getUser(t.studentId);
            const last = t.messages[t.messages.length - 1];
            return `
              <div class="list-item">
                <div style="min-width:0;flex:1">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px">
                    <strong style="font-size:0.88rem">${esc(partner?.name || 'Faculty')}</strong>
                    <span class="badge badge-muted">${esc(t.subject)}</span>
                    <span class="badge ${t.status === 'pending' ? 'badge-accent' : t.status === 'resolved' ? 'badge-success' : 'badge-info'}">${esc(t.status)}</span>
                  </div>
                  <div style="font-weight:700;font-size:0.88rem;color:var(--brand)">${esc(t.topic)}</div>
                  <div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px">${esc((last?.text || '').slice(0, 120))}${(last?.text || '').length > 120 ? '…' : ''}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-cr-thread="${esc(t.id)}">Open</button>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="card empty-state"><div class="empty-state-icon">${icon('message', 24)}</div><h3>No doubts posted yet</h3><p>Ask your teacher directly or use the 24/7 AI Doubt Solver anytime.</p></div>`}
    `;
  }

  container.innerHTML = `
    <div class="pw-classroom-hero ${getBatchBannerClass(batch)}">
      <button type="button" class="pw-back-pill" id="cr-back-batches">${icon('arrowLeft', 15)} All Batches</button>
      <div class="pw-classroom-hero-body">
        <div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <span class="pw-exam-pill">${esc(batch.stream || batch.classLevel || 'Coaching Batch')}</span>
            <span class="pw-code-pill">${icon('key', 12)} ${esc(batch.code)}</span>
          </div>
          <h2>${esc(batch.name)}</h2>
          <p>${esc(batch.schedule || '')}${batch.room ? ` • ${esc(batch.room)}` : ''} • ${batchTeachers.length} Faculty</p>
        </div>
        <div class="pw-classroom-stats">
          <div><strong>${subjects.length}</strong><span>Subjects</span></div>
          <div><strong>${batchNotes.length}</strong><span>Resources</span></div>
          <div><strong>${batchNotices.length}</strong><span>Notices</span></div>
        </div>
      </div>
    </div>

    <div class="pw-tabs-bar" role="tablist">
      <button type="button" class="pw-tab ${classroomTab === 'subjects' ? 'active' : ''}" data-cr-tab="subjects">${icon('bookOpen', 16)} Subjects</button>
      <button type="button" class="pw-tab ${classroomTab === 'schedule' ? 'active' : ''}" data-cr-tab="schedule">${icon('calendar', 16)} Schedule</button>
      <button type="button" class="pw-tab ${classroomTab === 'notices' ? 'active' : ''}" data-cr-tab="notices">${icon('megaphone', 16)} Notices</button>
      <button type="button" class="pw-tab ${classroomTab === 'doubts' ? 'active' : ''}" data-cr-tab="doubts">${icon('message', 16)} Ask Sir</button>
    </div>

    <div class="pw-tab-panel">${tabContentHtml}</div>
  `;

  // Bind classroom events
  container.querySelector('#cr-back-batches')?.addEventListener('click', () => {
    selectedBatchId = null;
    selectedSubject = null;
    renderBatchesExplorerPage(container, user, ctx);
  });
  container.querySelectorAll('[data-cr-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      classroomTab = btn.dataset.crTab;
      selectedSubject = null;
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
  container.querySelectorAll('[data-open-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSubject = btn.dataset.openSubject;
      subjectContentFilter = 'all';
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
  container.querySelector('#cr-back-subjects')?.addEventListener('click', () => {
    selectedSubject = null;
    renderBatchesExplorerPage(container, user, ctx);
  });
  container.querySelectorAll('[data-cr-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      subjectContentFilter = btn.dataset.crFilter;
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
  container.querySelector('#cr-upload-btn')?.addEventListener('click', () => {
    openUploadNoteModal(user, [batch], openModal, closeModal, () => renderBatchesExplorerPage(container, user, ctx));
  });
  container.querySelector('#cr-post-notice')?.addEventListener('click', () => {
    openPostNoticeModal(user, [batch], openModal, closeModal, () => renderBatchesExplorerPage(container, user, ctx));
  });
  container.querySelector('#cr-ask-sir')?.addEventListener('click', () => {
    openAskSirModal(user, batchTeachers, openModal, closeModal, (thr) => {
      selectThreadAndOpen(thr.id);
      navigate('inbox');
    });
  });
  container.querySelector('#cr-open-inbox')?.addEventListener('click', () => navigate('inbox'));
  container.querySelectorAll('[data-cr-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectThreadAndOpen(btn.dataset.crThread);
      navigate('inbox');
    });
  });
  container.querySelectorAll('[data-cr-preview]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.crPreview);
      if (note) openNotePreviewModal(note, openModal, closeModal, () => renderBatchesExplorerPage(container, user, ctx));
    });
  });
  container.querySelectorAll('[data-cr-dl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.crDl);
      if (note) { downloadNote(note); renderBatchesExplorerPage(container, user, ctx); }
    });
  });
  container.querySelectorAll('[data-cr-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteNote(btn.dataset.crDel);
      showToast('Deleted resource', 'info');
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
  container.querySelector('#cr-add-sched')?.addEventListener('click', () => {
    openModal({
      title: `Add Class Slot — ${batch.code}`,
      bodyHtml: `
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Day(s)</label><input class="input" id="sc-day" value="Mon / Wed" /></div>
          <div class="field"><label class="field-label">Time</label><input class="input" id="sc-time" value="04:00 PM – 05:30 PM" /></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Subject</label><select class="select" id="sc-subj">${subjects.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')}</select></div>
          <div class="field"><label class="field-label">Faculty</label><input class="input" id="sc-teacher" value="${esc(user.name)}" /></div>
        </div>
        <div class="field"><label class="field-label">Topic *</label><input class="input" id="sc-topic" placeholder="e.g. Gauss Law Numericals &amp; DPP-04" /></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="sc-save">Save Class Slot</button>`,
      onMount: (m) => {
        m.querySelector('#sc-save').addEventListener('click', () => {
          const topic = m.querySelector('#sc-topic').value.trim();
          if (!topic) return showToast('Please enter a topic.', 'error');
          const nextItems = [
            {
              id: `sch_${Date.now().toString(36)}`,
              day: m.querySelector('#sc-day').value.trim() || 'Upcoming',
              time: m.querySelector('#sc-time').value.trim() || 'TBA',
              subject: m.querySelector('#sc-subj').value,
              teacher: m.querySelector('#sc-teacher').value.trim() || user.name,
              topic,
            },
            ...(batch.scheduleItems || []),
          ];
          store.updateBatch(batch.id, { scheduleItems: nextItems });
          closeModal();
          showToast('Class slot added to schedule!', 'success');
          rerender();
        });
      },
    });
  });
  container.querySelectorAll('[data-del-sched]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = (batch.scheduleItems || []).filter((s) => s.id !== btn.dataset.delSched);
      store.updateBatch(batch.id, { scheduleItems: next });
      showToast('Schedule slot removed', 'info');
      renderBatchesExplorerPage(container, user, ctx);
    });
  });
}
