// Super Admin Control Panel: Batches & Codes, Teacher Approvals & Permissions,
// Student Management, Content Moderation, and App-Wide Settings
import { store } from '../store.js';
import { icon } from '../icons.js';
import { esc, initials, generateAccessCode, copyText, showToast, exportCsv, formatDate, timeAgo } from '../utils.js';

let studentSearch = '';
let studentBatchFilter = 'all';
let teacherFilter = 'all'; // 'all' | 'pending' | 'approved' | 'blocked'
let modTab = 'notes'; // 'notes' | 'notices'
let modSearch = '';

/* ============================================================================
   BATCHES & ACCESS CODES
   ============================================================================ */
export function renderBatchesPage(container, user, { openModal, closeModal, rerender }) {
  const { batches, users, notes } = store.state;
  const students = users.filter((u) => u.role === 'student');
  const teachers = users.filter((u) => u.role === 'teacher');

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Batches &amp; Access Codes</h2>
        <p>Create batches, customize banners, update student access codes anytime, and track enrollments.</p>
      </div>
      <button type="button" class="btn btn-primary" id="btn-add-batch">${icon('plus', 16)} Create New Batch</button>
    </div>

    <div class="batches-grid">
      ${batches.map((b) => {
        const sc = students.filter((s) => s.batchId === b.id).length;
        const nc = notes.filter((n) => n.batchId === b.id).length;
        const bt = teachers.filter((t) => (t.batchIds || []).includes(b.id) && store.isUserApprovedAndActive(t));
        return `
          <article class="card card-hover" style="padding:0;overflow:hidden">
            <div class="pw-batch-banner pw-grad-${esc(b.theme || 'indigo')}" style="padding:14px 18px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;position:relative;z-index:1">
                <span class="pw-exam-pill">${esc(b.stream)} • ${esc(b.classLevel)}</span>
                <span class="badge ${b.active !== false ? 'badge-success' : 'badge-muted'}">${b.active !== false ? 'Active' : 'Inactive'}</span>
              </div>
              <h3 class="pw-batch-title" style="margin-top:8px">${esc(b.name)}</h3>
            </div>
            <div style="padding:16px 18px">
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
                <div class="batch-code-box">${icon('key', 14)} <span>${esc(b.code)}</span></div>
                <button type="button" class="btn btn-soft btn-sm" data-copy-code="${esc(b.code)}">${icon('copy', 13)} Copy</button>
                <button type="button" class="btn btn-secondary btn-sm" data-regen-code="${esc(b.id)}">${icon('refresh', 13)} New Code</button>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
                ${(b.subjects || []).map((s) => `<span class="badge badge-muted">${esc(s)}</span>`).join('')}
              </div>
              <div style="font-size:0.8rem;color:var(--text-secondary);display:grid;gap:4px;padding-top:10px;border-top:1px solid var(--border)">
                <div><strong>Schedule:</strong> ${esc(b.schedule)} • ${esc(b.room)}</div>
                <div><strong>Enrolled:</strong> ${sc} students • ${nc} resources • ${bt.length} teachers</div>
              </div>
              <div style="display:flex;gap:8px;margin-top:12px">
                <button type="button" class="btn btn-secondary btn-sm" style="flex:1" data-edit-batch="${esc(b.id)}">${icon('edit', 14)} Edit Batch &amp; Code</button>
                <button type="button" class="btn btn-danger-soft btn-icon" data-del-batch="${esc(b.id)}" title="Delete">${icon('trash', 15)}</button>
              </div>
            </div>
          </article>
        `;
      }).join('') || `<div class="card empty-state"><h3>No batches yet</h3><p>Create your first batch to generate a Batch Access Code.</p></div>`}
    </div>
  `;

  container.querySelector('#btn-add-batch')?.addEventListener('click', () => openBatchModal(null, openModal, closeModal, rerender));
  container.querySelectorAll('[data-edit-batch]').forEach((btn) => btn.addEventListener('click', () => openBatchModal(store.getBatch(btn.dataset.editBatch), openModal, closeModal, rerender)));
  container.querySelectorAll('[data-copy-code]').forEach((btn) => btn.addEventListener('click', () => copyText(btn.dataset.copyCode, `Copied ${btn.dataset.copyCode}`)));
  container.querySelectorAll('[data-regen-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = store.getBatch(btn.dataset.regenCode);
      if (!b) return;
      const newCode = generateAccessCode(b.name);
      store.updateBatch(b.id, { code: newCode });
      showToast(`Updated access code: ${newCode}`, 'success');
      rerender();
    });
  });
  container.querySelectorAll('[data-del-batch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = store.getBatch(btn.dataset.delBatch);
      if (!b) return;
      openModal({
        title: 'Delete Batch?',
        bodyHtml: `<p style="color:var(--text-secondary)">Delete <strong>${esc(b.name)}</strong> (${esc(b.code)})?</p>`,
        footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-danger" id="cf-del-b">Delete</button>`,
        onMount: (m) => m.querySelector('#cf-del-b').addEventListener('click', () => { store.deleteBatch(b.id); closeModal(); showToast('Batch deleted', 'info'); rerender(); }),
      });
    });
  });
}

function openBatchModal(existing, openModal, closeModal, onSuccess) {
  const allSubjects = ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Reasoning'];
  const themes = ['indigo', 'violet', 'emerald', 'amber', 'sky', 'rose'];
  openModal({
    title: existing ? 'Edit Batch & Access Code' : 'Create New Batch',
    bodyHtml: `
      <form id="batch-form">
        <div class="field"><label class="field-label">Batch Name *</label><input class="input" id="bf-name" required value="${esc(existing?.name || '')}" placeholder="e.g. JEE Lakshya 2027" /></div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Batch Access Code *</label><input class="input" id="bf-code" style="font-family:var(--font-mono);text-transform:uppercase;font-weight:700" value="${esc(existing?.code || '')}" placeholder="Auto-generated if blank" /></div>
          <div class="field"><label class="field-label">Banner Theme</label><select class="select" id="bf-theme">${themes.map((t) => `<option value="${t}" ${(existing?.theme || 'indigo') === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select></div>
        </div>
        <div class="form-grid-3">
          <div class="field"><label class="field-label">Target Exam</label><input class="input" id="bf-stream" value="${esc(existing?.stream || 'JEE Main & Adv')}" /></div>
          <div class="field"><label class="field-label">Class</label><select class="select" id="bf-level">${['Class 9', 'Class 10', 'Class 11', 'Class 12', 'Dropper'].map((l) => `<option value="${l}" ${existing?.classLevel === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="field"><label class="field-label">Room</label><input class="input" id="bf-room" value="${esc(existing?.room || 'Hall A')}" /></div>
        </div>
        <div class="field"><label class="field-label">Schedule Timings</label><input class="input" id="bf-schedule" value="${esc(existing?.schedule || 'Mon–Sat • 7:00 AM – 10:30 AM')}" /></div>
        <div class="field"><label class="field-label">Subjects</label><div class="check-chips">${allSubjects.map((s) => `<label class="check-chip"><input type="checkbox" name="bf-subj" value="${s}" ${(existing?.subjects || ['Physics', 'Chemistry', 'Mathematics']).includes(s) ? 'checked' : ''} /><span>${s}</span></label>`).join('')}</div></div>
        <label class="switch"><input type="checkbox" id="bf-active" ${existing?.active === false ? '' : 'checked'} /><span class="switch-track"></span><span style="font-size:0.84rem;font-weight:600">Batch active (allow student sign-in with code)</span></label>
      </form>
    `,
    footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="bf-save">${existing ? 'Save Changes' : 'Create Batch'}</button>`,
    onMount: (m) => {
      m.querySelector('#bf-save').addEventListener('click', () => {
        const name = m.querySelector('#bf-name').value.trim();
        if (!name) return showToast('Batch name is required.', 'error');
        const subjects = [...m.querySelectorAll('input[name="bf-subj"]:checked')].map((i) => i.value);
        const payload = {
          name,
          code: m.querySelector('#bf-code').value.trim().toUpperCase() || generateAccessCode(name),
          theme: m.querySelector('#bf-theme').value,
          classLevel: m.querySelector('#bf-level').value,
          stream: m.querySelector('#bf-stream').value.trim() || 'Competitive Coaching',
          room: m.querySelector('#bf-room').value.trim() || 'Hall A',
          schedule: m.querySelector('#bf-schedule').value.trim() || 'Mon–Sat',
          subjects: subjects.length ? subjects : ['General'],
          active: m.querySelector('#bf-active').checked,
        };
        const res = existing ? store.updateBatch(existing.id, payload) : store.addBatch(payload);
        if (!res.ok) return showToast(res.error, 'error');
        closeModal();
        showToast(existing ? 'Batch updated!' : `Created batch (${res.batch.code})`, 'success');
        onSuccess();
      });
    },
  });
}

/* ============================================================================
   TEACHER MANAGEMENT — Approve / Block / Remove, Batch Assign & Permission Toggles
   ============================================================================ */
export function renderTeachersPage(container, user, { openModal, closeModal, rerender }) {
  const allTeachers = store.state.users.filter((u) => u.role === 'teacher');
  const pendingCount = allTeachers.filter((t) => store.isTeacherPending(t) && !store.isUserBlocked(t)).length;
  const approvedCount = allTeachers.filter((t) => store.isUserApprovedAndActive(t)).length;
  const blockedCount = allTeachers.filter((t) => store.isUserBlocked(t)).length;

  const filtered = allTeachers.filter((t) => {
    if (teacherFilter === 'pending') return store.isTeacherPending(t) && !store.isUserBlocked(t);
    if (teacherFilter === 'approved') return store.isUserApprovedAndActive(t);
    if (teacherFilter === 'blocked') return store.isUserBlocked(t);
    return true;
  });

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Teacher Management &amp; Approvals</h2>
        <p>Approve new teachers, assign batches, block/remove access, and toggle Upload &amp; Notice permissions.</p>
      </div>
      <button type="button" class="btn btn-primary" id="btn-add-teacher">${icon('userPlus', 16)} Pre-Register Teacher</button>
    </div>

    <div class="pill-tabs">
      <button type="button" class="pill-tab ${teacherFilter === 'all' ? 'active' : ''}" data-tf="all">All (${allTeachers.length})</button>
      <button type="button" class="pill-tab ${teacherFilter === 'pending' ? 'active' : ''}" data-tf="pending">Pending Approval (${pendingCount})</button>
      <button type="button" class="pill-tab ${teacherFilter === 'approved' ? 'active' : ''}" data-tf="approved">Approved (${approvedCount})</button>
      <button type="button" class="pill-tab ${teacherFilter === 'blocked' ? 'active' : ''}" data-tf="blocked">Blocked (${blockedCount})</button>
    </div>

    ${filtered.length ? `
      <div style="display:flex;flex-direction:column;gap:14px">
        ${filtered.map((t) => {
          const isBlocked = store.isUserBlocked(t);
          const isPending = store.isTeacherPending(t) && !isBlocked;
          const canUpload = t.permissions?.canUpload !== false;
          const canNotice = t.permissions?.canPostNotices !== false;
          return `
            <article class="card" style="${isPending ? 'border-color:var(--warning-border);background:#fffdf5' : isBlocked ? 'border-color:var(--danger-border)' : ''}">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:14px">
                <div style="display:flex;align-items:center;gap:12px;min-width:220px">
                  <div class="avatar avatar-lg avatar-teacher">${esc(initials(t.name))}</div>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <strong style="font-size:1rem">${esc(t.name)}</strong>
                      <span class="badge ${isBlocked ? 'badge-danger' : isPending ? 'badge-accent' : 'badge-success'}">
                        ${isBlocked ? 'Blocked' : isPending ? 'Pending Approval' : 'Approved'}
                      </span>
                    </div>
                    <div style="font-size:0.8rem;color:var(--text-muted)">${esc(t.email)} • ${esc((t.subjects || []).join(', '))}</div>
                    <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">
                      ${(t.batchIds || []).map((bid) => {
                        const b = store.getBatch(bid);
                        return b ? `<span class="badge badge-brand">${esc(b.code)}</span>` : '';
                      }).join('') || `<span class="badge badge-muted">No batches assigned</span>`}
                    </div>
                  </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:8px;min-width:220px">
                  <label class="switch" style="justify-content:space-between">
                    <span style="font-size:0.8rem;font-weight:600;color:var(--text-secondary)">Can Upload Notes/DPPs</span>
                    <input type="checkbox" data-toggle-upload="${esc(t.id)}" ${canUpload ? 'checked' : ''} />
                    <span class="switch-track"></span>
                  </label>
                  <label class="switch" style="justify-content:space-between">
                    <span style="font-size:0.8rem;font-weight:600;color:var(--text-secondary)">Can Post Notices</span>
                    <input type="checkbox" data-toggle-notice="${esc(t.id)}" ${canNotice ? 'checked' : ''} />
                    <span class="switch-track"></span>
                  </label>
                </div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid var(--border);justify-content:flex-end">
                ${isPending || isBlocked ? `<button type="button" class="btn btn-primary btn-sm" data-approve-t="${esc(t.id)}">${icon('checkCircle', 14)} ${isBlocked ? 'Restore & Approve' : 'Approve Teacher'}</button>` : ''}
                ${!isBlocked ? `<button type="button" class="btn btn-danger-soft btn-sm" data-block-t="${esc(t.id)}">${icon('lock', 14)} Block</button>` : ''}
                <button type="button" class="btn btn-secondary btn-sm" data-edit-teacher="${esc(t.id)}">${icon('edit', 14)} Assign Batches</button>
                <button type="button" class="btn btn-ghost btn-sm" style="color:var(--danger)" data-del-teacher="${esc(t.id)}">${icon('trash', 14)} Remove</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `<div class="card empty-state"><div class="empty-state-icon">${icon('briefcase', 24)}</div><h3>No teachers in this view</h3><p>Teachers who sign up will appear under Pending Approval.</p></div>`}
  `;

  container.querySelectorAll('[data-tf]').forEach((b) => b.addEventListener('click', () => { teacherFilter = b.dataset.tf; rerender(); }));
  container.querySelector('#btn-add-teacher')?.addEventListener('click', () => openTeacherModal(null, openModal, closeModal, rerender));
  container.querySelectorAll('[data-edit-teacher]').forEach((b) => b.addEventListener('click', () => openTeacherModal(store.getUser(b.dataset.editTeacher), openModal, closeModal, rerender)));
  container.querySelectorAll('[data-approve-t]').forEach((b) => b.addEventListener('click', () => {
    store.updateUser(b.dataset.approveT, { approved: true, status: 'active' });
    showToast('Teacher approved!', 'success');
    rerender();
  }));
  container.querySelectorAll('[data-block-t]').forEach((b) => b.addEventListener('click', () => {
    store.updateUser(b.dataset.blockT, { status: 'blocked', approved: false });
    showToast('Teacher blocked from accessing batches', 'warning');
    rerender();
  }));
  container.querySelectorAll('[data-del-teacher]').forEach((b) => b.addEventListener('click', () => {
    const t = store.getUser(b.dataset.delTeacher);
    if (!t) return;
    store.deleteUser(t.id);
    showToast(`Removed ${t.name}`, 'info');
    rerender();
  }));
  container.querySelectorAll('[data-toggle-upload]').forEach((inp) => inp.addEventListener('change', () => {
    const t = store.getUser(inp.dataset.toggleUpload);
    if (!t) return;
    store.updateUser(t.id, { permissions: { ...(t.permissions || { canPostNotices: true }), canUpload: inp.checked } });
    showToast(`${t.name}: Upload ${inp.checked ? 'enabled' : 'disabled'}`, 'info');
  }));
  container.querySelectorAll('[data-toggle-notice]').forEach((inp) => inp.addEventListener('change', () => {
    const t = store.getUser(inp.dataset.toggleNotice);
    if (!t) return;
    store.updateUser(t.id, { permissions: { ...(t.permissions || { canUpload: true }), canPostNotices: inp.checked } });
    showToast(`${t.name}: Notices ${inp.checked ? 'enabled' : 'disabled'}`, 'info');
  }));
}

function openTeacherModal(existing, openModal, closeModal, onSuccess) {
  const { batches } = store.state;
  const allSubjects = ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'];
  openModal({
    title: existing ? `Assign Batches: ${existing.name}` : 'Pre-Register Teacher',
    bodyHtml: `
      <form id="teacher-form">
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Full Name *</label><input class="input" id="tf-name" required value="${esc(existing?.name || '')}" /></div>
          <div class="field"><label class="field-label">Email *</label><input class="input" id="tf-email" type="email" required value="${esc(existing?.email || '')}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Experience / Bio</label><input class="input" id="tf-exp" value="${esc(existing?.experience || '')}" placeholder="e.g. 9 yrs • IIT Bombay" /></div>
          <div class="field"><label class="field-label">Phone</label><input class="input" id="tf-phone" value="${esc(existing?.phone || '')}" /></div>
        </div>
        <div class="field"><label class="field-label">Subjects Taught</label><div class="check-chips">${allSubjects.map((s) => `<label class="check-chip"><input type="checkbox" name="tf-subj" value="${s}" ${(existing?.subjects || []).includes(s) ? 'checked' : ''} /><span>${s}</span></label>`).join('')}</div></div>
        <div class="field"><label class="field-label">Assigned Batches</label><div class="check-chips">${batches.map((b) => `<label class="check-chip"><input type="checkbox" name="tf-batch" value="${esc(b.id)}" ${(existing?.batchIds || []).includes(b.id) ? 'checked' : ''} /><span>${esc(b.name)} (${esc(b.code)})</span></label>`).join('')}</div></div>
      </form>
    `,
    footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="tf-save">${existing ? 'Save Assignments' : 'Pre-Register & Approve'}</button>`,
    onMount: (m) => {
      m.querySelector('#tf-save').addEventListener('click', () => {
        const name = m.querySelector('#tf-name').value.trim();
        const email = m.querySelector('#tf-email').value.trim();
        if (!name || !email) return showToast('Name and email are required.', 'error');
        const subjects = [...m.querySelectorAll('input[name="tf-subj"]:checked')].map((i) => i.value);
        const batchIds = [...m.querySelectorAll('input[name="tf-batch"]:checked')].map((i) => i.value);
        const payload = {
          role: 'teacher', name, email,
          phone: m.querySelector('#tf-phone')?.value.trim() || '+91 —',
          experience: m.querySelector('#tf-exp').value.trim() || 'Faculty Member',
          subjects: subjects.length ? subjects : ['General'],
          batchIds,
          approved: existing ? (existing.approved !== false) : true,
          status: existing ? (existing.status || 'active') : 'active',
          permissions: existing?.permissions || { canUpload: true, canPostNotices: true },
        };
        const res = existing ? store.updateUser(existing.id, payload) : store.addUserAdmin(payload);
        if (!res.ok) return showToast(res.error, 'error');
        closeModal();
        showToast(existing ? 'Teacher updated!' : 'Teacher pre-registered & approved!', 'success');
        onSuccess();
      });
    },
  });
}

/* ============================================================================
   STUDENT MANAGEMENT — Search, Shift Batch, Block / Remove, CSV Export
   ============================================================================ */
export function renderStudentsPage(container, user, { openModal, closeModal, rerender }) {
  const { batches } = store.state;
  const allStudents = store.state.users.filter((u) => u.role === 'student');
  const filtered = allStudents.filter((s) => {
    if (studentBatchFilter !== 'all' && s.batchId !== studentBatchFilter) return false;
    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase();
      const b = store.getBatch(s.batchId);
      if (!`${s.name} ${s.email} ${s.rollNo || ''} ${b?.name || ''} ${b?.code || ''}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  container.innerHTML = `
    <div class="section-header">
      <div><h2>Students Management</h2><p>Search by name or batch, shift students across batches, block, or remove access.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-secondary" id="btn-export-csv">${icon('download', 15)} Export CSV</button>
        <button type="button" class="btn btn-primary" id="btn-add-student">${icon('userPlus', 16)} Add Student</button>
      </div>
    </div>

    <div class="filter-bar">
      <div class="input-group search-wrap"><span class="input-icon">${icon('search', 16)}</span><input type="search" class="input" id="st-search" placeholder="Search by student name, email, roll no, or batch…" value="${esc(studentSearch)}" /></div>
      <select class="select" id="st-batch-filter">
        <option value="all">All Batches (${allStudents.length})</option>
        ${batches.map((b) => `<option value="${esc(b.id)}" ${studentBatchFilter === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
      </select>
    </div>

    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Student</th><th>Roll No</th><th>Shift Batch</th><th>Status</th><th style="text-align:right">Actions</th></tr>
        </thead>
        <tbody>
          ${filtered.map((s) => {
            const isBlocked = store.isUserBlocked(s);
            return `
              <tr>
                <td>
                  <div style="display:flex;align-items:center;gap:10px">
                    <div class="avatar avatar-sm avatar-student">${esc(initials(s.name))}</div>
                    <div><div style="font-weight:700">${esc(s.name)}</div><div style="font-size:0.75rem;color:var(--text-muted)">${esc(s.email)}</div></div>
                  </div>
                </td>
                <td style="font-family:var(--font-mono);font-size:0.8rem">${esc(s.rollNo || '—')}</td>
                <td>
                  <select class="select" style="padding:5px 8px;font-size:0.8rem;min-width:165px" data-shift-student="${esc(s.id)}">
                    <option value="">Unassigned</option>
                    ${batches.map((b) => `<option value="${esc(b.id)}" ${s.batchId === b.id ? 'selected' : ''}>${esc(b.code)} — ${esc(b.name)}</option>`).join('')}
                  </select>
                </td>
                <td><span class="badge ${isBlocked ? 'badge-danger' : 'badge-success'}">${isBlocked ? 'Blocked' : 'Active'}</span></td>
                <td style="text-align:right;white-space:nowrap">
                  <button type="button" class="btn ${isBlocked ? 'btn-soft' : 'btn-danger-soft'} btn-sm" data-toggle-block-s="${esc(s.id)}">${isBlocked ? 'Unblock' : 'Block'}</button>
                  <button type="button" class="btn btn-ghost btn-icon" data-del-student="${esc(s.id)}" title="Remove">${icon('trash', 15)}</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;

  const searchEl = container.querySelector('#st-search');
  searchEl?.addEventListener('input', () => {
    studentSearch = searchEl.value;
    const pos = searchEl.selectionStart;
    rerender();
    const next = container.querySelector('#st-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });
  container.querySelector('#st-batch-filter')?.addEventListener('change', (e) => { studentBatchFilter = e.target.value; rerender(); });
  container.querySelectorAll('[data-shift-student]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const s = store.getUser(sel.dataset.shiftStudent);
      const b = store.getBatch(sel.value);
      store.updateUser(sel.dataset.shiftStudent, { batchId: sel.value });
      showToast(`Shifted ${s?.name || 'student'} to ${b ? b.code : 'Unassigned'}`, 'success');
    });
  });
  container.querySelectorAll('[data-toggle-block-s]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = store.getUser(btn.dataset.toggleBlockS);
      if (!s) return;
      const next = store.isUserBlocked(s) ? 'active' : 'blocked';
      store.updateUser(s.id, { status: next });
      showToast(`${s.name} is now ${next}`, next === 'blocked' ? 'warning' : 'success');
      rerender();
    });
  });
  container.querySelector('#btn-export-csv')?.addEventListener('click', () => {
    exportCsv('gurukul_hub_students.csv', ['Roll No', 'Name', 'Email', 'Batch', 'Batch Code', 'Status'], filtered.map((s) => {
      const b = store.getBatch(s.batchId);
      return [s.rollNo || '', s.name, s.email, b?.name || 'Unassigned', b?.code || '', s.status || 'active'];
    }));
    showToast('Exported student CSV', 'success');
  });
  container.querySelector('#btn-add-student')?.addEventListener('click', () => openStudentModal(openModal, closeModal, rerender));
  container.querySelectorAll('[data-del-student]').forEach((btn) => btn.addEventListener('click', () => {
    const s = store.getUser(btn.dataset.delStudent);
    if (!s) return;
    store.deleteUser(s.id);
    showToast(`Removed ${s.name}`, 'info');
    rerender();
  }));
}

function openStudentModal(openModal, closeModal, onSuccess) {
  const { batches } = store.state;
  openModal({
    title: 'Pre-Register New Student',
    bodyHtml: `
      <form id="student-form">
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Full Name *</label><input class="input" id="sf-name" required /></div>
          <div class="field"><label class="field-label">Email *</label><input class="input" id="sf-email" type="email" required /></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Assigned Batch *</label><select class="select" id="sf-batch">${batches.map((b) => `<option value="${esc(b.id)}">${esc(b.name)} (${esc(b.code)})</option>`).join('')}</select></div>
          <div class="field"><label class="field-label">Phone</label><input class="input" id="sf-phone" placeholder="+91 98XXXXXXXX" /></div>
        </div>
      </form>
    `,
    footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="sf-save">Enroll Student</button>`,
    onMount: (m) => m.querySelector('#sf-save').addEventListener('click', () => {
      const name = m.querySelector('#sf-name').value.trim();
      const email = m.querySelector('#sf-email').value.trim();
      if (!name || !email) return showToast('Name and email are required.', 'error');
      const res = store.addUserAdmin({ role: 'student', name, email, batchId: m.querySelector('#sf-batch').value, phone: m.querySelector('#sf-phone').value.trim() || '+91 —', status: 'active' });
      if (!res.ok) return showToast(res.error, 'error');
      closeModal();
      showToast('Student pre-registered!', 'success');
      onSuccess();
    }),
  });
}

/* ============================================================================
   CONTENT MODERATION (Edit or Delete ANY Note, DPP, PYQ, or Notice)
   ============================================================================ */
export function renderModerationPage(container, user, { openModal, closeModal, rerender }) {
  const { notes, notices } = store.state;
  const q = modSearch.trim().toLowerCase();

  const filteredNotes = notes.filter((n) => !q || `${n.title} ${n.subject} ${n.type} ${store.getUser(n.uploadedBy)?.name || ''}`.toLowerCase().includes(q));
  const filteredNotices = notices.filter((n) => !q || `${n.title} ${n.body} ${n.category} ${store.getUser(n.postedBy)?.name || ''}`.toLowerCase().includes(q));

  container.innerHTML = `
    <div class="section-header">
      <div><h2>Content Moderation</h2><p>Edit or delete any Note, DPP, PYQ, or Notice uploaded by any teacher across all batches.</p></div>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
      <div class="pill-tabs" style="margin-bottom:0">
        <button type="button" class="pill-tab ${modTab === 'notes' ? 'active' : ''}" data-mtab="notes">Notes, DPPs &amp; PYQs (${notes.length})</button>
        <button type="button" class="pill-tab ${modTab === 'notices' ? 'active' : ''}" data-mtab="notices">Notices (${notices.length})</button>
      </div>
      <div class="input-group" style="min-width:240px;flex:1;max-width:340px">
        <span class="input-icon">${icon('search', 16)}</span>
        <input type="search" class="input" id="mod-search" placeholder="Filter by title or author…" value="${esc(modSearch)}" />
      </div>
    </div>

    ${modTab === 'notes' ? `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Title</th><th>Type</th><th>Batch</th><th>Author</th><th>Posted</th><th style="text-align:right">Moderate</th></tr></thead>
          <tbody>
            ${filteredNotes.map((n) => `
              <tr>
                <td><strong>${esc(n.title)}</strong><div style="font-size:0.75rem;color:var(--text-muted)">${esc(n.subject)} • ${esc(n.chapter || '')}</div></td>
                <td><span class="badge badge-brand">${esc(n.type)}</span></td>
                <td><span class="badge badge-muted">${esc(store.getBatch(n.batchId)?.code || '—')}</span></td>
                <td>${esc(store.getUser(n.uploadedBy)?.name || 'Staff')}</td>
                <td style="font-size:0.78rem;color:var(--text-muted)">${timeAgo(n.createdAt)}</td>
                <td style="text-align:right;white-space:nowrap">
                  <button type="button" class="btn btn-secondary btn-sm" data-mod-edit-note="${esc(n.id)}">${icon('edit', 13)} Edit</button>
                  <button type="button" class="btn btn-danger-soft btn-sm" data-mod-del-note="${esc(n.id)}">${icon('trash', 13)}</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px">No matching vault items.</td></tr>`}
          </tbody>
        </table>
      </div>
    ` : `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Notice</th><th>Urgency</th><th>Audience</th><th>Author</th><th>Posted</th><th style="text-align:right">Moderate</th></tr></thead>
          <tbody>
            ${filteredNotices.map((n) => `
              <tr>
                <td><strong>${esc(n.title)}</strong><div style="font-size:0.75rem;color:var(--text-muted)">${esc(n.body.slice(0, 70))}${n.body.length > 70 ? '…' : ''}</div></td>
                <td><span class="badge ${n.priority === 'urgent' ? 'badge-danger' : n.priority === 'important' ? 'badge-accent' : 'badge-info'}">${esc(n.priority)}</span></td>
                <td>${n.batchId === 'all' ? 'All Batches' : esc(store.getBatch(n.batchId)?.code || '—')}</td>
                <td>${esc(store.getUser(n.postedBy)?.name || 'Admin')}</td>
                <td style="font-size:0.78rem;color:var(--text-muted)">${timeAgo(n.createdAt)}</td>
                <td style="text-align:right;white-space:nowrap">
                  <button type="button" class="btn btn-secondary btn-sm" data-mod-edit-notice="${esc(n.id)}">${icon('edit', 13)} Edit</button>
                  <button type="button" class="btn btn-danger-soft btn-sm" data-mod-del-notice="${esc(n.id)}">${icon('trash', 13)}</button>
                </td>
              </tr>
            `).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px">No matching notices.</td></tr>`}
          </tbody>
        </table>
      </div>
    `}
  `;

  container.querySelectorAll('[data-mtab]').forEach((b) => b.addEventListener('click', () => { modTab = b.dataset.mtab; rerender(); }));
  const se = container.querySelector('#mod-search');
  se?.addEventListener('input', () => {
    modSearch = se.value;
    const pos = se.selectionStart;
    rerender();
    const nx = container.querySelector('#mod-search');
    if (nx) { nx.focus(); nx.setSelectionRange(pos, pos); }
  });
  container.querySelectorAll('[data-mod-del-note]').forEach((b) => b.addEventListener('click', () => { store.deleteNote(b.dataset.modDelNote); showToast('Vault item deleted', 'info'); rerender(); }));
  container.querySelectorAll('[data-mod-del-notice]').forEach((b) => b.addEventListener('click', () => { store.deleteNotice(b.dataset.modDelNotice); showToast('Notice deleted', 'info'); rerender(); }));
  container.querySelectorAll('[data-mod-edit-note]').forEach((b) => b.addEventListener('click', () => {
    const n = store.state.notes.find((x) => x.id === b.dataset.modEditNote);
    if (!n) return;
    openModal({
      title: 'Edit Vault Resource',
      bodyHtml: `
        <div class="field"><label class="field-label">Title</label><input class="input" id="me-title" value="${esc(n.title)}" /></div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Type</label><select class="select" id="me-type">${['Study Notes', 'PYQ Paper', 'Formula Sheet', 'DPP', 'PDF Handout'].map((t) => `<option value="${t}" ${n.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field"><label class="field-label">Subject</label><input class="input" id="me-subj" value="${esc(n.subject)}" /></div>
        </div>
        <div class="field"><label class="field-label">Description</label><textarea class="textarea" id="me-desc" rows="3">${esc(n.description || '')}</textarea></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="me-save">Save Changes</button>`,
      onMount: (m) => m.querySelector('#me-save').addEventListener('click', () => {
        store.updateNote(n.id, {
          title: m.querySelector('#me-title').value.trim() || n.title,
          type: m.querySelector('#me-type').value,
          subject: m.querySelector('#me-subj').value.trim() || n.subject,
          description: m.querySelector('#me-desc').value.trim(),
        });
        closeModal(); showToast('Updated resource', 'success'); rerender();
      }),
    });
  }));
  container.querySelectorAll('[data-mod-edit-notice]').forEach((b) => b.addEventListener('click', () => {
    const n = store.state.notices.find((x) => x.id === b.dataset.modEditNotice);
    if (!n) return;
    openModal({
      title: 'Edit Notice',
      bodyHtml: `
        <div class="field"><label class="field-label">Title</label><input class="input" id="mn-title" value="${esc(n.title)}" /></div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Urgency</label><select class="select" id="mn-pri">${['urgent', 'important', 'info'].map((p) => `<option value="${p}" ${n.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
          <div class="field"><label class="field-label">Pinned</label><select class="select" id="mn-pin"><option value="true" ${n.pinned ? 'selected' : ''}>Yes</option><option value="false" ${!n.pinned ? 'selected' : ''}>No</option></select></div>
        </div>
        <div class="field"><label class="field-label">Message</label><textarea class="textarea" id="mn-body" rows="4">${esc(n.body)}</textarea></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button><button type="button" class="btn btn-primary" id="mn-save">Save Changes</button>`,
      onMount: (m) => m.querySelector('#mn-save').addEventListener('click', () => {
        store.updateNotice(n.id, {
          title: m.querySelector('#mn-title').value.trim() || n.title,
          priority: m.querySelector('#mn-pri').value,
          pinned: m.querySelector('#mn-pin').value === 'true',
          body: m.querySelector('#mn-body').value.trim() || n.body,
        });
        closeModal(); showToast('Updated notice', 'success'); rerender();
      }),
    });
  }));
}

/* ============================================================================
   APP-WIDE SETTINGS
   ============================================================================ */
export function renderSettingsPage(container, user, { openModal, closeModal, onReset }) {
  const { settings } = store.state;
  container.innerHTML = `
    <div class="section-header"><div><h2>App-Wide Settings</h2><p>Institute branding, signup toggles, AI Doubt Solver, and global alert banner.</p></div></div>
    <div class="dash-grid">
      <form class="card" id="settings-form">
        <div class="card-header"><div class="card-title">${icon('settings', 18)} Institute Profile</div></div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Institute Name</label><input class="input" id="set-name" value="${esc(settings.instituteName)}" /></div>
          <div class="field"><label class="field-label">Academic Session</label><input class="input" id="set-session" value="${esc(settings.session)}" /></div>
        </div>
        <div class="field"><label class="field-label">Tagline</label><input class="input" id="set-tagline" value="${esc(settings.tagline)}" /></div>
        <div class="form-grid-2">
          <div class="field"><label class="field-label">Support Email</label><input class="input" id="set-email" value="${esc(settings.email)}" /></div>
          <div class="field"><label class="field-label">Helpline Phone</label><input class="input" id="set-phone" value="${esc(settings.phone)}" /></div>
        </div>
        <div class="field"><label class="field-label">Campus Address</label><input class="input" id="set-addr" value="${esc(settings.address)}" /></div>
        <div class="field"><label class="field-label">Global Top Alert Banner</label><input class="input" id="set-alert" value="${esc(settings.globalAlertBanner || '')}" placeholder="Leave blank to hide" /></div>
        <div style="display:flex;flex-direction:column;gap:12px;margin:14px 0 18px">
          <label class="switch"><input type="checkbox" id="set-signup" ${settings.allowStudentSignup ? 'checked' : ''} /><span class="switch-track"></span><div><div style="font-size:0.86rem;font-weight:700">Allow Student Self-Signup</div></div></label>
          <label class="switch"><input type="checkbox" id="set-ai" ${settings.enableAiSolver ? 'checked' : ''} /><span class="switch-track"></span><div><div style="font-size:0.86rem;font-weight:700">Enable 24/7 AI Doubt Solver</div></div></label>
        </div>
        <button type="submit" class="btn btn-primary">${icon('check', 16)} Save Settings</button>
      </form>
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card">
          <div class="card-title" style="margin-bottom:8px">${icon('shield', 18)} Firebase Cloud Firestore</div>
          <p style="font-size:0.85rem;color:var(--text-secondary);line-height:1.55">Connected to <code class="inline-code">gurukul-hub-20414</code>. Only the owner email (<code class="inline-code">vijaykumar.09.ashok@gmail.com</code>) has Super Admin access.</p>
        </div>
        <div class="card" style="border-color:var(--brand-border);background:var(--brand-soft)">
          <div class="card-title" style="color:var(--brand);margin-bottom:6px">${icon('zap', 18)} Seed Starter Data</div>
          <p style="font-size:0.83rem;color:var(--text-secondary);margin-bottom:12px">Add sample batches (<code class="inline-code">JEE-APEX-27</code>, <code class="inline-code">NEET-SANK-27</code>, <code class="inline-code">FOUND-10-A</code>, <code class="inline-code">JEE-DROP-27</code>), notes, PYQs &amp; live notices to Firestore.</p>
          <button type="button" class="btn btn-primary btn-sm" id="btn-seed-firestore">${icon('plus', 14)} Seed Sample Data</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    store.updateSettings({
      instituteName: container.querySelector('#set-name').value.trim() || 'Gurukul Hub Academy',
      session: container.querySelector('#set-session').value.trim() || '2026–27',
      tagline: container.querySelector('#set-tagline').value.trim(),
      email: container.querySelector('#set-email').value.trim(),
      phone: container.querySelector('#set-phone').value.trim(),
      address: container.querySelector('#set-addr').value.trim(),
      globalAlertBanner: container.querySelector('#set-alert').value.trim(),
      allowStudentSignup: container.querySelector('#set-signup').checked,
      enableAiSolver: container.querySelector('#set-ai').checked,
    });
    showToast('Settings saved!', 'success');
    onReset(false);
  });
  container.querySelector('#btn-seed-firestore')?.addEventListener('click', async () => {
    const res = await store.seedSampleData(user.id);
    if (res.ok) { showToast('Starter data seeded to Firestore!', 'success'); onReset(false); }
    else showToast(res.error || 'Could not seed.', 'error');
  });
}
