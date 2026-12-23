// Batch Notes & PYQ Vault — Role-scoped browsing, real file upload, preview modal & real PDF download
import { store } from '../store.js';
import { icon } from '../icons.js';
import {
  esc, timeAgo, formatBytes, showToast, renderRichText,
  createStudyNotePdfBlob, triggerDownload,
} from '../utils.js';

let vaultFilters = {
  search: '',
  type: 'all',
  subject: 'all',
  batchId: 'all',
  sort: 'newest',
};

const NOTE_TYPES = ['Study Notes', 'PYQ Paper', 'Formula Sheet', 'DPP', 'PDF Handout'];

function typeBadgeClass(type) {
  if (type === 'PYQ Paper') return 'badge-accent';
  if (type === 'Formula Sheet') return 'badge-success';
  if (type === 'DPP') return 'badge-info';
  return 'badge-brand';
}

export function renderVaultPage(container, user, { openModal, closeModal }) {
  const canManage = store.canUserUpload(user);
  const visibleBatches = store.getVisibleBatches(user);
  const allVisibleNotes = store.getVisibleNotes(user);

  const subjects = [...new Set(allVisibleNotes.map((n) => n.subject).concat(['Physics', 'Chemistry', 'Mathematics', 'Biology']))];

  // Apply filters
  let filtered = allVisibleNotes.filter((n) => {
    if (vaultFilters.type !== 'all' && n.type !== vaultFilters.type) return false;
    if (vaultFilters.subject !== 'all' && n.subject !== vaultFilters.subject) return false;
    if (canManage && vaultFilters.batchId !== 'all' && n.batchId !== vaultFilters.batchId) return false;
    if (vaultFilters.search.trim()) {
      const q = vaultFilters.search.toLowerCase();
      const hay = `${n.title} ${n.subject} ${n.chapter || ''} ${n.description || ''} ${n.type} ${n.year || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (vaultFilters.sort === 'downloads') filtered.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
  else if (vaultFilters.sort === 'title') filtered.sort((a, b) => a.title.localeCompare(b.title));
  else filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const studentBatch = user.role === 'student' ? store.getBatch(user.batchId) : null;

  container.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Batch Notes &amp; PYQ Vault</h2>
        <p>${user.role === 'student'
          ? `Showing exclusive study materials, PDFs & PYQs for <strong>${esc(studentBatch?.name || 'your batch')}</strong> (${esc(studentBatch?.code || '—')}).`
          : `Upload, organize, and share study notes, PDFs, DPP sheets, and PYQ booklets by batch and subject.`}</p>
      </div>
      ${canManage ? `<button type="button" class="btn btn-primary" id="btn-upload-note">${icon('upload', 16)} Upload Notes / PYQ</button>` : ''}
    </div>

    <div class="pill-tabs" role="tablist">
      <button type="button" class="pill-tab ${vaultFilters.type === 'all' ? 'active' : ''}" data-vault-type="all">All (${allVisibleNotes.length})</button>
      ${NOTE_TYPES.map((t) => {
        const cnt = allVisibleNotes.filter((n) => n.type === t).length;
        return `<button type="button" class="pill-tab ${vaultFilters.type === t ? 'active' : ''}" data-vault-type="${esc(t)}">${esc(t)} (${cnt})</button>`;
      }).join('')}
    </div>

    <div class="filter-bar">
      <div class="input-group search-wrap">
        <span class="input-icon">${icon('search', 16)}</span>
        <input type="search" class="input" id="vault-search" placeholder="Search notes, chapter, PYQ year, or topic…" value="${esc(vaultFilters.search)}" />
      </div>
      <select class="select" id="vault-subject" aria-label="Filter by Subject">
        <option value="all">All Subjects</option>
        ${subjects.map((s) => `<option value="${esc(s)}" ${vaultFilters.subject === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
      </select>
      ${canManage ? `
        <select class="select" id="vault-batch" aria-label="Filter by Batch">
          <option value="all">All Batches</option>
          ${visibleBatches.map((b) => `<option value="${esc(b.id)}" ${vaultFilters.batchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      ` : ''}
      <select class="select" id="vault-sort" aria-label="Sort notes">
        <option value="newest" ${vaultFilters.sort === 'newest' ? 'selected' : ''}>Newest First</option>
        <option value="downloads" ${vaultFilters.sort === 'downloads' ? 'selected' : ''}>Most Downloaded</option>
        <option value="title" ${vaultFilters.sort === 'title' ? 'selected' : ''}>Title A–Z</option>
      </select>
    </div>

    ${filtered.length ? `
      <div class="notes-grid">
        ${filtered.map((n) => {
          const batch = store.getBatch(n.batchId);
          const author = store.getUser(n.uploadedBy);
          const allowEdit = user.role === 'admin' || (user.role === 'teacher' && (n.uploadedBy === user.id || (user.batchIds || []).includes(n.batchId)));
          return `
            <article class="note-card">
              <div class="note-card-top">
                <span class="badge ${typeBadgeClass(n.type)}">${esc(n.type)}</span>
                <span class="badge badge-muted">${esc(n.subject)}</span>
              </div>
              <h3 class="note-title">${esc(n.title)}</h3>
              <p class="note-desc">${esc(n.description || n.chapter || 'Official Gurukul Hub study material.')}</p>
              <div class="note-meta">
                ${canManage ? `<span>${icon('layers', 13)} ${esc(batch?.code || 'Batch')}</span>` : ''}
                ${n.year ? `<span>${icon('calendar', 13)} ${esc(n.year)}</span>` : ''}
                <span>${icon('fileText', 13)} ${esc(n.fileSize || 'PDF')}</span>
                <span>${icon('download', 13)} ${n.downloads || 0}</span>
              </div>
              <div style="font-size:0.74rem;color:var(--text-subtle)">
                By <strong style="color:var(--text-muted)">${esc(author?.name || 'Faculty')}</strong> • ${timeAgo(n.createdAt)}
              </div>
              <div class="note-actions">
                <button type="button" class="btn btn-soft btn-sm" style="flex:1" data-preview-note="${esc(n.id)}">${icon('eye', 14)} Preview</button>
                <button type="button" class="btn btn-primary btn-sm" style="flex:1" data-download-note="${esc(n.id)}">${icon('download', 14)} Download</button>
                ${allowEdit ? `<button type="button" class="btn btn-ghost btn-icon" title="Delete" data-delete-note="${esc(n.id)}">${icon('trash', 15)}</button>` : ''}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="card empty-state">
        <div class="empty-state-icon">${icon('vault', 24)}</div>
        <h3>No matching notes or PYQs</h3>
        <p>Try clearing your filters or search query.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="vault-clear-filters">Clear Filters</button>
      </div>
    `}
  `;

  // Bind type tabs
  container.querySelectorAll('[data-vault-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      vaultFilters.type = btn.dataset.vaultType;
      renderVaultPage(container, user, { openModal, closeModal });
    });
  });

  // Bind search & selects
  const searchEl = container.querySelector('#vault-search');
  searchEl?.addEventListener('input', () => {
    vaultFilters.search = searchEl.value;
    const pos = searchEl.selectionStart;
    renderVaultPage(container, user, { openModal, closeModal });
    const next = container.querySelector('#vault-search');
    if (next) { next.focus(); next.setSelectionRange(pos, pos); }
  });

  container.querySelector('#vault-subject')?.addEventListener('change', (e) => {
    vaultFilters.subject = e.target.value;
    renderVaultPage(container, user, { openModal, closeModal });
  });
  container.querySelector('#vault-batch')?.addEventListener('change', (e) => {
    vaultFilters.batchId = e.target.value;
    renderVaultPage(container, user, { openModal, closeModal });
  });
  container.querySelector('#vault-sort')?.addEventListener('change', (e) => {
    vaultFilters.sort = e.target.value;
    renderVaultPage(container, user, { openModal, closeModal });
  });
  container.querySelector('#vault-clear-filters')?.addEventListener('click', () => {
    vaultFilters = { search: '', type: 'all', subject: 'all', batchId: 'all', sort: 'newest' };
    renderVaultPage(container, user, { openModal, closeModal });
  });

  // Upload button
  container.querySelector('#btn-upload-note')?.addEventListener('click', () => {
    openUploadNoteModal(user, visibleBatches, openModal, closeModal, () => {
      renderVaultPage(container, user, { openModal, closeModal });
    });
  });

  // Preview buttons
  container.querySelectorAll('[data-preview-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.previewNote);
      if (note) openNotePreviewModal(note, openModal, closeModal, () => renderVaultPage(container, user, { openModal, closeModal }));
    });
  });

  // Download buttons
  container.querySelectorAll('[data-download-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.downloadNote);
      if (note) {
        downloadNote(note);
        renderVaultPage(container, user, { openModal, closeModal });
      }
    });
  });

  // Delete buttons
  container.querySelectorAll('[data-delete-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = store.state.notes.find((n) => n.id === btn.dataset.deleteNote);
      if (!note) return;
      openModal({
        title: 'Delete Study Material?',
        bodyHtml: `<p style="color:var(--text-secondary)">Are you sure you want to permanently remove <strong>${esc(note.title)}</strong> from the Batch Vault?</p>`,
        footerHtml: `
          <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
          <button type="button" class="btn btn-danger" id="confirm-del-note">Delete</button>
        `,
        onMount: (m) => {
          m.querySelector('#confirm-del-note').addEventListener('click', () => {
            store.deleteNote(note.id);
            closeModal();
            showToast('Study material deleted', 'info');
            renderVaultPage(container, user, { openModal, closeModal });
          });
        },
      });
    });
  });
}

export function downloadNote(note) {
  store.incrementDownload(note.id);
  const safeName = (note.fileName || `${note.title.replace(/[^a-z0-9]+/gi, '_')}.pdf`).replace(/\s+/g, '_');

  if (note.fileUrl) {
    window.open(note.fileUrl, '_blank', 'noopener,noreferrer');
    showToast('Opening linked study material…', 'success');
    return;
  }

  if (note.dataUrl) {
    triggerDownload(note.dataUrl, safeName);
    showToast(`Downloading ${safeName}`, 'success');
    return;
  }

  const batch = store.getBatch(note.batchId);
  const author = store.getUser(note.uploadedBy);
  const pdfBlob = createStudyNotePdfBlob({
    title: note.title,
    subtitle: `${note.type}  |  ${note.subject}  |  ${batch ? batch.name : 'All Batches'}`,
    meta: `Chapter: ${note.chapter || 'Core Syllabus'}  •  Uploaded by: ${author?.name || 'Faculty'}  •  Year: ${note.year || '2026'}`,
    body: `${note.description ? note.description + '\n\n' : ''}${note.content || 'Refer to your classroom handout for complete diagrams and solutions.'}`,
    footer: `${store.state.settings.instituteName} (${batch?.code || 'VAULT'})`,
  });
  triggerDownload(pdfBlob, safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);
  showToast(`Downloaded PDF: ${safeName}`, 'success');
}

export function openNotePreviewModal(note, openModal, closeModal, onAfterDownload) {
  const batch = store.getBatch(note.batchId);
  const author = store.getUser(note.uploadedBy);

  let previewBody = '';
  if (note.fileUrl) {
    previewBody = `
      <div style="display:flex;flex-direction:column;gap:12px">
        <div style="padding:14px 16px;background:var(--brand-soft);border:1px solid var(--brand-border);border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="min-width:0">
            <div style="font-weight:700;font-size:0.88rem;color:var(--brand)">External Resource / PDF Link</div>
            <div style="font-size:0.78rem;color:var(--text-muted);word-break:break-all">${esc(note.fileUrl)}</div>
          </div>
          <a href="${esc(note.fileUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open Link ${icon('arrowRight', 13)}</a>
        </div>
        ${note.description ? `<p style="font-size:0.88rem;color:var(--text-secondary)">${esc(note.description)}</p>` : ''}
        ${note.content ? `<div class="rich-doc">${renderRichText(note.content)}</div>` : ''}
      </div>
    `;
  } else if (note.dataUrl && note.fileType?.startsWith('image/')) {
    previewBody = `<img src="${note.dataUrl}" alt="${esc(note.title)}" class="img-preview" />`;
  } else if (note.dataUrl && note.fileType === 'application/pdf') {
    previewBody = `<iframe src="${note.dataUrl}" class="pdf-embed" title="${esc(note.title)}"></iframe>`;
  } else {
    previewBody = `
      <div style="background:#f8fafc;border:1px solid var(--border);border-radius:12px;padding:18px 22px">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <span class="badge ${typeBadgeClass(note.type)}">${esc(note.type)}</span>
          <span class="badge badge-muted">${esc(note.subject)}</span>
          <span class="badge badge-muted">${esc(batch?.name || 'Batch')}</span>
          ${note.year ? `<span class="badge badge-muted">Year ${esc(note.year)}</span>` : ''}
        </div>
        <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:14px">
          Uploaded by <strong>${esc(author?.name || 'Faculty')}</strong> • ${esc(note.chapter || 'General')} • ${esc(note.fileSize || 'PDF Ready')} • ${note.downloads || 0} downloads
        </p>
        ${note.description ? `<div style="padding:10px 13px;background:#eef2ff;border-radius:8px;color:#312e81;font-size:0.86rem;margin-bottom:14px">${esc(note.description)}</div>` : ''}
        <div class="rich-doc">${renderRichText(note.content || 'No inline preview text was provided for this file. Click Download to save it locally.')}</div>
      </div>
    `;
  }

  openModal({
    title: note.title,
    size: 'lg',
    bodyHtml: previewBody,
    footerHtml: `
      <button type="button" class="btn btn-secondary" id="prev-print">${icon('printer', 15)} Print</button>
      <button type="button" class="btn btn-primary" id="prev-download">${icon('download', 15)} Download PDF</button>
    `,
    onMount: (m) => {
      m.querySelector('#prev-print').addEventListener('click', () => window.print());
      m.querySelector('#prev-download').addEventListener('click', () => {
        downloadNote(note);
        if (onAfterDownload) onAfterDownload();
      });
    },
  });
}

export function openUploadNoteModal(user, visibleBatches, openModal, closeModal, onSuccess) {
  let attachedFile = null; // { fileName, fileSize, fileType, dataUrl, textContent }

  openModal({
    title: 'Upload Study Note, PDF or PYQ',
    size: 'lg',
    bodyHtml: `
      <form id="upload-note-form">
        <div class="field">
          <label class="field-label" for="un-title">Title *</label>
          <input class="input" id="un-title" required placeholder="e.g. Wave Optics — Interference &amp; Diffraction Notes" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label class="field-label" for="un-type">Material Type</label>
            <select class="select" id="un-type">
              ${NOTE_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="un-batch">Target Batch *</label>
            <select class="select" id="un-batch" required>
              ${visibleBatches.map((b) => `<option value="${esc(b.id)}">${esc(b.name)} (${esc(b.code)})</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="un-subject">Subject</label>
            <select class="select" id="un-subject">
              ${['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'].map((s) => `<option value="${s}" ${(user.subjects || [])[0] === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="un-chapter">Chapter / Topic</label>
            <input class="input" id="un-chapter" placeholder="e.g. Wave Optics" />
          </div>
          <div class="field">
            <label class="field-label" for="un-year">Exam Year (optional)</label>
            <input class="input" id="un-year" placeholder="2026" value="2026" />
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="un-desc">Short Description</label>
          <input class="input" id="un-desc" placeholder="Brief summary shown on the Vault card…" />
        </div>
        <div class="field">
          <label class="field-label" for="un-url">External PDF / Google Drive Link (recommended for large files)</label>
          <input class="input" id="un-url" type="url" placeholder="https://drive.google.com/file/d/... or direct .pdf URL" />
        </div>
        <div class="field">
          <label class="field-label">Or Attach Small File (PDF, Image, TXT/MD — max 700 KB inline for Firestore)</label>
          <div class="file-dropzone" id="un-dropzone">
            <input type="file" id="un-file" accept=".pdf,.png,.jpg,.jpeg,.txt,.md" hidden />
            <div style="color:var(--brand);margin-bottom:6px">${icon('upload', 24)}</div>
            <div id="un-file-label" style="font-size:0.86rem;font-weight:600;color:var(--text-secondary)">Click to browse a PDF, image, or note file</div>
            <div style="font-size:0.74rem;color:var(--text-muted);margin-top:3px">Or write rich study notes below to auto-generate a downloadable PDF.</div>
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="un-content">Study Note Content / PYQ Questions (supports ## Headings &amp; **bold**)</label>
          <textarea class="textarea" id="un-content" rows="5" placeholder="## Key Formulas&#10;- Write formulas, theory summary, or PYQ questions here…"></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
      <button type="button" class="btn btn-primary" id="un-submit">${icon('upload', 15)} Publish to Vault</button>
    `,
    onMount: (m) => {
      const drop = m.querySelector('#un-dropzone');
      const fileInput = m.querySelector('#un-file');
      const fileLabel = m.querySelector('#un-file-label');

      const handleFile = (file) => {
        if (!file) return;
        if (file.size > 700 * 1024) {
          showToast('File exceeds 700 KB Firestore document limit. Use a smaller file or paste note text below to auto-generate a PDF.', 'warning');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          attachedFile = {
            fileName: file.name,
            fileSize: formatBytes(file.size),
            fileType: file.type || 'application/octet-stream',
            dataUrl: typeof reader.result === 'string' ? reader.result : null,
          };
          fileLabel.innerHTML = `<span style="color:var(--success)">✓ Selected: ${esc(file.name)} (${esc(attachedFile.fileSize)})</span>`;
        };
        reader.readAsDataURL(file);

        if (file.type === 'text/plain' || /\.(txt|md)$/i.test(file.name)) {
          const tr = new FileReader();
          tr.onload = () => {
            const ta = m.querySelector('#un-content');
            if (ta && !ta.value.trim()) ta.value = String(tr.result || '').slice(0, 6000);
          };
          tr.readAsText(file);
        }
      };

      drop.addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', () => handleFile(fileInput.files?.[0]));
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
      drop.addEventListener('drop', (e) => {
        e.preventDefault();
        drop.classList.remove('drag');
        handleFile(e.dataTransfer?.files?.[0]);
      });

      m.querySelector('#un-submit').addEventListener('click', () => {
        const title = m.querySelector('#un-title').value.trim();
        const batchId = m.querySelector('#un-batch').value;
        if (!title) {
          showToast('Please enter a title for this study material.', 'error');
          return;
        }
        if (!batchId) {
          showToast('Please select a target batch.', 'error');
          return;
        }
        const content = m.querySelector('#un-content').value.trim();
        const fileUrl = m.querySelector('#un-url')?.value.trim() || '';
        store.addNote({
          title,
          type: m.querySelector('#un-type').value,
          batchId,
          subject: m.querySelector('#un-subject').value,
          chapter: m.querySelector('#un-chapter').value.trim() || 'Core Topic',
          year: m.querySelector('#un-year').value.trim() || '2026',
          description: m.querySelector('#un-desc').value.trim(),
          uploadedBy: user.id,
          content: content || (fileUrl ? `External study resource link attached above.` : `## ${title}\nStudy material posted by ${user.name}. Use the Download button to save a copy for offline revision.`),
          fileName: attachedFile?.fileName || `${title.replace(/[^a-z0-9]+/gi, '_').slice(0, 42)}.pdf`,
          fileSize: fileUrl ? 'External Link' : (attachedFile?.fileSize || `${Math.max(120, Math.round(content.length / 4 + 180))} KB`),
          fileType: attachedFile?.fileType || 'application/pdf',
          dataUrl: attachedFile?.dataUrl || null,
          fileUrl: fileUrl || null,
        });
        closeModal();
        showToast('Published to Batch Notes & PYQ Vault!', 'success');
        if (onSuccess) onSuccess();
      });
    },
  });
}
