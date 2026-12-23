// Utility helpers: escaping, formatting, toasts, real PDF generator, CSV export

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function initials(name = '') {
  const parts = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, '').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() || 'GH';
}

export function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.max(0, Math.floor(diff / 1000));
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function generateAccessCode(batchName = 'BATCH') {
  const clean = batchName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 8) || 'GURU';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) rand += chars[Math.floor(Math.random() * chars.length)];
  return `${clean}-${rand}`;
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function showToast(message, type = 'info', duration = 3200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const iconSvg =
    type === 'success'
      ? '✓'
      : type === 'error'
      ? '!'
      : type === 'warning'
      ? '▲'
      : 'i';
  el.innerHTML = `<span class="toast-icon">${iconSvg}</span><span class="toast-msg">${esc(message)}</span>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, duration);
}

export function copyText(text, label = 'Copied to clipboard') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(label, 'success'),
      () => fallbackCopy(text, label)
    );
  } else {
    fallbackCopy(text, label);
  }
}

function fallbackCopy(text, label) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(label, 'success');
  } catch {
    showToast('Copy failed — please copy manually', 'error');
  }
  ta.remove();
}

// Sanitize text for standard PDF Type1 Helvetica encoding
function pdfSafe(str) {
  return String(str ?? '')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/±/g, '+/-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/°/g, ' deg ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi')
    .replace(/Δ/g, 'Delta ')
    .replace(/θ/g, 'theta')
    .replace(/λ/g, 'lambda')
    .replace(/μ/g, 'mu')
    .replace(/Ω/g, 'Ohm')
    .replace(/∞/g, 'inf')
    .replace(/≈/g, '~=')
    .replace(/[•▪]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text, maxChars = 84) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

// Generates a real valid multi-page PDF Blob directly in the browser (no external library!)
export function createStudyNotePdfBlob({ title, subtitle, meta, body, footer }) {
  const pages = [];
  const rawLines = [];
  rawLines.push({ text: title, font: 'F2', size: 17, gap: 22 });
  if (subtitle) rawLines.push({ text: subtitle, font: 'F1', size: 11, gap: 16, color: '0.22 0.24 0.34' });
  if (meta) rawLines.push({ text: meta, font: 'F1', size: 9, gap: 18, color: '0.40 0.45 0.54' });
  rawLines.push({ text: '________________________________________________________________________________', font: 'F1', size: 9, gap: 16, color: '0.80 0.83 0.90' });

  const bodyLines = String(body || '').replace(/\r/g, '').split('\n');
  for (const line of bodyLines) {
    if (!line.trim()) {
      rawLines.push({ text: '', font: 'F1', size: 10, gap: 9 });
      continue;
    }
    const isHeading = /^#{1,3}\s+/.test(line) || /^(Q\d+[.:]|Section\s+\d+|Key\s+Formulas?|Practice\s+Problems?|Answer\s+Key)/i.test(line.trim());
    const clean = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '');
    const wrapped = wrapLine(clean, isHeading ? 72 : 88);
    wrapped.forEach((wl, idx) => {
      rawLines.push({
        text: wl,
        font: isHeading ? 'F2' : 'F1',
        size: isHeading ? 11.5 : 10,
        gap: isHeading && idx === 0 ? 17 : 14,
        color: isHeading ? '0.18 0.16 0.52' : '0.12 0.15 0.22',
      });
    });
  }

  let curPage = [];
  let y = 780;
  for (const item of rawLines) {
    if (y - item.gap < 64) {
      pages.push(curPage);
      curPage = [];
      y = 780;
    }
    curPage.push({ ...item, y });
    y -= item.gap;
  }
  if (curPage.length) pages.push(curPage);
  if (!pages.length) pages.push([{ text: title, font: 'F2', size: 16, y: 780, color: '0.1 0.1 0.2' }]);

  const objects = [];
  const addObj = (str) => {
    objects.push(str);
    return objects.length;
  };

  const catalogId = addObj(''); // 1
  const pagesId = addObj('');   // 2
  const font1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const font2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds = [];
  pages.forEach((pLines, pIdx) => {
    let stream = 'BT\n';
    // Header brand strip text
    stream += '0.22 0.19 0.64 rg /F2 8 Tf 50 812 Td (GURUKUL HUB  |  OFFICIAL STUDY MATERIAL) Tj ET\n';
    for (const item of pLines) {
      if (!item.text) continue;
      const color = item.color || '0.08 0.1 0.18';
      stream += `BT ${color} rg /${item.font} ${item.size} Tf 50 ${item.y} Td (${pdfSafe(item.text)}) Tj ET\n`;
    }
    const fText = `${footer || 'Gurukul Hub Academy'}  |  Page ${pIdx + 1} of ${pages.length}`;
    stream += `BT 0.45 0.48 0.56 rg /F1 8 Tf 50 32 Td (${pdfSafe(fText)}) Tj ET\n`;

    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function triggerDownload(blobOrDataUrl, filename) {
  const a = document.createElement('a');
  let revokeUrl = null;
  if (typeof blobOrDataUrl === 'string') {
    a.href = blobOrDataUrl;
  } else {
    revokeUrl = URL.createObjectURL(blobOrDataUrl);
    a.href = revokeUrl;
  }
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (revokeUrl) setTimeout(() => URL.revokeObjectURL(revokeUrl), 2500);
}

export function exportCsv(filename, headers, rows) {
  const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(escapeCell).join(',')];
  rows.forEach((r) => lines.push(r.map(escapeCell).join(',')));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

// Safe lightweight Markdown-ish renderer for study notes & AI explanations
export function renderRichText(text) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n');
  const out = [];
  let inList = false;

  const fmtInline = (s) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      if (inList) { out.push('</ul>'); inList = false; }
      continue;
    }
    if (/^###\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h4>${fmtInline(line.replace(/^###\s+/, ''))}</h4>`);
    } else if (/^##\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3>${fmtInline(line.replace(/^##\s+/, ''))}</h3>`);
    } else if (/^#\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2>${fmtInline(line.replace(/^#\s+/, ''))}</h2>`);
    } else if (/^[-•]\s+/.test(line.trim())) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${fmtInline(line.trim().replace(/^[-•]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(line.trim())) {
      if (!inList) { out.push('<ul class="num-list">'); inList = true; }
      out.push(`<li>${fmtInline(line.trim())}</li>`);
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p>${fmtInline(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('');
}
