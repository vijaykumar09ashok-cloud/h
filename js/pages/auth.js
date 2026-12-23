// Authentication Page — Firebase Email/Password + Google Sign-In + Batch Access Code
import { store } from '../store.js';
import { icon } from '../icons.js';
import { esc, showToast } from '../utils.js';

let authState = {
  mode: 'login', // 'login' | 'signup'
  role: 'student', // 'student' | 'teacher' | 'admin'
  error: '',
  busy: false,
  form: {
    name: '',
    email: '',
    password: '',
    phone: '',
    batchCode: '',
    subject: 'Physics',
  },
};

function googleLogoSvg() {
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.16 3.57-8.82z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24z"/>
    <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l3.99-3.1z"/>
    <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l3.99 3.1c.95-2.85 3.6-4.96 6.73-4.96z"/>
  </svg>`;
}

export function renderAuthPage(container, onSuccess) {
  const { settings, batches, pendingGoogleUser } = store.state;
  const activeBatches = batches.filter((b) => b.active !== false);
  const matchedBatch = authState.role === 'student' ? store.getBatchByCode(authState.form.batchCode) : null;
  const notConfigured = !store.configured;

  // Special onboarding screen when a new Google user needs to pick their Role & Batch Access Code
  if (pendingGoogleUser) {
    container.innerHTML = `
      <div class="auth-page">
        <section class="auth-hero">
          <div class="auth-hero-inner">
            <div class="auth-brand">
              ${icon('logo', 42)}
              <div class="auth-brand-text">
                <h1>${esc(settings.instituteName)}</h1>
                <span>${esc(settings.tagline)}</span>
              </div>
            </div>
            <h2 class="auth-hero-title">Almost There, <em>${esc(pendingGoogleUser.name.split(' ')[0])}!</em></h2>
            <p class="auth-hero-desc">Your Google account is verified. Select your role and enter your Batch Access Code (for Students) to unlock your live dashboard.</p>
          </div>
          <div class="auth-hero-stats">
            <div class="auth-stat"><strong>${activeBatches.length}</strong><span>Live Batches</span></div>
            <div class="auth-stat"><strong>24/7</strong><span>Cloud Sync</span></div>
          </div>
        </section>

        <section class="auth-panel">
          <div class="auth-card">
            <h2 style="font-size:1.3rem;font-weight:800;margin-bottom:4px">Complete Your Profile</h2>
            <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:16px">Signed in as <strong>${esc(pendingGoogleUser.email)}</strong></p>

            <div class="field-label" style="margin-bottom:8px">Select Your Role</div>
            <div class="role-selector">
              <button type="button" class="role-card ${authState.role === 'student' ? 'active' : ''}" data-auth-role="student">${icon('graduation', 20)}<span>Student</span></button>
              <button type="button" class="role-card ${authState.role === 'teacher' ? 'active' : ''}" data-auth-role="teacher">${icon('briefcase', 20)}<span>Teacher</span></button>
              <button type="button" class="role-card ${authState.role === 'admin' ? 'active' : ''}" data-auth-role="admin">${icon('shield', 20)}<span>Super Admin</span></button>
            </div>

            ${authState.error ? `<div class="auth-error" role="alert">${icon('alertTriangle', 16)}<span>${esc(authState.error)}</span></div>` : ''}

            <form id="google-onboard-form">
              ${authState.role === 'student' ? `
                <div class="field">
                  <label class="field-label" for="auth-batch-code">Batch Access Code *</label>
                  <div class="input-group">
                    <span class="input-icon">${icon('key', 16)}</span>
                    <input class="input" id="auth-batch-code" type="text" style="font-family:var(--font-mono);text-transform:uppercase;font-weight:700" placeholder="e.g. JEE-APEX-27" value="${esc(authState.form.batchCode)}" required />
                  </div>
                  <div id="batch-match-container">
                    ${activeBatches.length ? `<div class="code-chips">${activeBatches.map((b) => `<button type="button" class="code-chip" data-fill-code="${esc(b.code)}">${esc(b.code)}</button>`).join('')}</div>` : `<span class="field-hint">No batches exist yet in Firestore. Sign in as Super Admin first to create one or seed sample data.</span>`}
                  </div>
                </div>
              ` : ''}
              ${authState.role === 'teacher' ? `
                <div class="field">
                  <label class="field-label" for="auth-subject">Primary Subject</label>
                  <select class="select" id="auth-subject">
                    ${['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'].map((s) => `<option value="${s}" ${authState.form.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </div>
              ` : ''}
              <button type="submit" class="btn btn-primary btn-block" ${authState.busy ? 'disabled' : ''}>
                ${authState.busy ? 'Saving Profile…' : 'Enter Gurukul Hub'} ${icon('arrowRight', 16)}
              </button>
              <button type="button" class="btn btn-ghost btn-block" id="btn-cancel-google" style="margin-top:8px">Use a Different Account</button>
            </form>
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-auth-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        authState.role = btn.dataset.authRole;
        authState.error = '';
        renderAuthPage(container, onSuccess);
      });
    });
    const codeInput = container.querySelector('#auth-batch-code');
    codeInput?.addEventListener('input', () => { authState.form.batchCode = codeInput.value.toUpperCase(); });
    container.querySelectorAll('[data-fill-code]').forEach((chip) => {
      chip.addEventListener('click', () => {
        authState.form.batchCode = chip.dataset.fillCode;
        if (codeInput) codeInput.value = chip.dataset.fillCode;
      });
    });
    container.querySelector('#auth-subject')?.addEventListener('change', (e) => { authState.form.subject = e.target.value; });
    container.querySelector('#btn-cancel-google')?.addEventListener('click', async () => {
      await store.logout();
      authState.error = '';
      renderAuthPage(container, onSuccess);
    });
    container.querySelector('#google-onboard-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      authState.busy = true;
      authState.error = '';
      renderAuthPage(container, onSuccess);
      const res = await store.completePendingGoogleProfile({
        role: authState.role,
        batchCode: authState.form.batchCode,
        subjects: [authState.form.subject],
      });
      authState.busy = false;
      if (!res.ok) {
        authState.error = res.error;
        renderAuthPage(container, onSuccess);
        return;
      }
      showToast(`Welcome to Gurukul Hub, ${res.user.name}!`, 'success');
      onSuccess(res.user);
    });
    return;
  }

  container.innerHTML = `
    <div class="auth-page">
      <section class="auth-hero">
        <div class="auth-hero-inner">
          <div class="auth-brand">
            ${icon('logo', 42)}
            <div class="auth-brand-text">
              <h1>${esc(settings.instituteName)}</h1>
              <span>${esc(settings.tagline)}</span>
            </div>
          </div>
          <h2 class="auth-hero-title">One Digital Campus for <em>Every Batch,</em> Doubt &amp; PYQ.</h2>
          <p class="auth-hero-desc">
            Powered by <strong>Firebase Authentication &amp; Cloud Firestore</strong> — real-time syncing across Super Admin, Faculty, and Student devices with secure Batch Access Codes.
          </p>
          <div class="auth-features">
            <div class="auth-feature">
              <div class="auth-feature-icon">${icon('key', 18)}</div>
              <div>
                <h3>Batch Access Code Isolation</h3>
                <p>Students unlock strictly their assigned batch notes, PYQs, teachers, and notices.</p>
              </div>
            </div>
            <div class="auth-feature">
              <div class="auth-feature-icon">${icon('sparkles', 18)}</div>
              <div>
                <h3>24/7 AI Doubt Solver + Ask Sir Inbox</h3>
                <p>Step-by-step instant solutions anytime, plus real-time direct chat with your teacher.</p>
              </div>
            </div>
            <div class="auth-feature">
              <div class="auth-feature-icon">${icon('megaphone', 18)}</div>
              <div>
                <h3>Real-Time Live Notice Board</h3>
                <p>Post closures, extra classes, and exam updates that push instantaneously to every student.</p>
              </div>
            </div>
          </div>
        </div>
        <div class="auth-hero-stats">
          <div class="auth-stat"><strong>${activeBatches.length}</strong><span>Active Batches</span></div>
          <div class="auth-stat"><strong>Live</strong><span>Cloud Sync</span></div>
          <div class="auth-stat"><strong>Google</strong><span>&amp; Email Auth</span></div>
          <div class="auth-stat"><strong>24/7</strong><span>AI Doubt Solver</span></div>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <div class="auth-mobile-brand">
            ${icon('logo', 36)}
            <div>
              <div style="font-weight:800;font-size:1.1rem;line-height:1.1">${esc(settings.instituteName)}</div>
              <div style="font-size:0.74rem;color:var(--text-muted)">Session ${esc(settings.session)}</div>
            </div>
          </div>

          ${notConfigured ? `
            <div class="auth-error" style="background:var(--warning-soft);border-color:var(--warning-border);color:#92400e;flex-direction:column;align-items:flex-start;gap:4px">
              <strong style="display:flex;align-items:center;gap:6px">${icon('alertTriangle', 15)} Firebase Config Required</strong>
              <span style="font-size:0.78rem">Paste your Firebase web config for <code class="inline-code">gurukul-hub-20414</code> inside <code class="inline-code">js/firebase-config.js</code>, then refresh.</span>
            </div>
          ` : ''}

          <h2 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:4px">
            ${authState.mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:18px">
            ${authState.mode === 'login' ? 'Sign in with Email/Password or Google to access Gurukul Hub.' : 'Register with Email/Password or Google and join your batch.'}
          </p>

          <div class="auth-mode-tabs" role="tablist">
            <button type="button" class="auth-mode-tab ${authState.mode === 'login' ? 'active' : ''}" data-auth-mode="login">Log In</button>
            <button type="button" class="auth-mode-tab ${authState.mode === 'signup' ? 'active' : ''}" data-auth-mode="signup">Sign Up</button>
          </div>

          <div class="field-label" style="margin-bottom:8px">Select Your Role</div>
          ${(() => {
            const ownerMatch = store.isOwnerEmail(authState.form.email);
            if (!ownerMatch && authState.role === 'admin') authState.role = 'student';
            return `
              <div class="role-selector" id="role-selector" role="radiogroup" aria-label="Select Role" style="grid-template-columns:${ownerMatch ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)'}">
                <button type="button" class="role-card ${authState.role === 'student' ? 'active' : ''}" data-auth-role="student">${icon('graduation', 20)}<span>Student</span></button>
                <button type="button" class="role-card ${authState.role === 'teacher' ? 'active' : ''}" data-auth-role="teacher">${icon('briefcase', 20)}<span>Teacher</span></button>
                ${ownerMatch ? `<button type="button" class="role-card ${authState.role === 'admin' ? 'active' : ''}" data-auth-role="admin">${icon('shield', 20)}<span>Super Admin</span></button>` : ''}
              </div>
              ${!ownerMatch ? `<div style="font-size:0.72rem;color:var(--text-subtle);margin:-10px 0 12px;display:flex;align-items:center;gap:5px">${icon('lock', 12)} <span>Super Admin tab is locked strictly to the institute owner email.</span></div>` : ''}
            `;
          })()}

          ${authState.error ? `<div class="auth-error" role="alert">${icon('alertTriangle', 16)}<span>${esc(authState.error)}</span></div>` : ''}

          <form id="auth-form" novalidate>
            ${authState.mode === 'signup' ? `
              <div class="field">
                <label class="field-label" for="auth-name">Full Name</label>
                <input class="input" id="auth-name" type="text" placeholder="e.g. Priya Sharma" value="${esc(authState.form.name)}" required />
              </div>
            ` : ''}

            <div class="field">
              <label class="field-label" for="auth-email">Email Address</label>
              <div class="input-group">
                <span class="input-icon">${icon('mail', 16)}</span>
                <input class="input" id="auth-email" type="email" placeholder="you@gurukulhub.in" value="${esc(authState.form.email)}" required autocomplete="username" />
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="auth-password">
                <span>Password</span>
                ${authState.mode === 'login' ? `<button type="button" id="btn-forgot-pw" style="background:none;border:none;color:var(--brand);font-size:0.75rem;font-weight:600;padding:0">Forgot password?</button>` : ''}
              </label>
              <div class="input-group">
                <span class="input-icon">${icon('lock', 16)}</span>
                <input class="input" id="auth-password" type="password" placeholder="${authState.mode === 'signup' ? 'Min 6 characters' : 'Enter password'}" value="${esc(authState.form.password)}" required autocomplete="${authState.mode === 'login' ? 'current-password' : 'new-password'}" />
              </div>
            </div>

            ${authState.role === 'student' ? `
              <div class="field">
                <label class="field-label" for="auth-batch-code">
                  <span>Batch Access Code</span>
                  <span class="badge badge-accent">Required for Students</span>
                </label>
                <div class="input-group">
                  <span class="input-icon">${icon('key', 16)}</span>
                  <input class="input" id="auth-batch-code" type="text" style="font-family:var(--font-mono);text-transform:uppercase;font-weight:700" placeholder="e.g. JEE-APEX-27" value="${esc(authState.form.batchCode)}" required />
                </div>
                <div id="batch-match-container">
                  ${authState.form.batchCode.trim() ? (matchedBatch
                    ? `<div class="batch-match-pill valid">${icon('checkCircle', 14)} <span>Matched: ${esc(matchedBatch.name)}</span></div>`
                    : `<div class="batch-match-pill invalid">${icon('alertTriangle', 14)} <span>No active batch found for "${esc(authState.form.batchCode.toUpperCase())}"</span></div>`)
                    : activeBatches.length ? `<span class="field-hint">Active batch codes in Firestore:</span>` : `<span class="field-hint">No batches yet — sign in as Super Admin to create or seed batches.</span>`}
                </div>
                ${activeBatches.length ? `
                  <div class="code-chips">
                    ${activeBatches.map((b) => `<button type="button" class="code-chip" data-fill-code="${esc(b.code)}" title="${esc(b.name)}">${esc(b.code)}</button>`).join('')}
                  </div>
                ` : ''}
              </div>
            ` : ''}

            ${authState.mode === 'signup' && authState.role === 'teacher' ? `
              <div class="field">
                <label class="field-label" for="auth-subject">Primary Subject</label>
                <select class="select" id="auth-subject">
                  ${['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English'].map((s) => `<option value="${s}" ${authState.form.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
            ` : ''}

            ${authState.mode === 'signup' ? `
              <div class="field">
                <label class="field-label" for="auth-phone">Mobile Number (optional)</label>
                <input class="input" id="auth-phone" type="tel" placeholder="+91 98XXXXXXXX" value="${esc(authState.form.phone)}" />
              </div>
            ` : ''}

            <button type="submit" class="btn btn-primary btn-block" style="padding:11px;margin-top:4px" ${authState.busy || notConfigured ? 'disabled' : ''}>
              ${authState.busy ? 'Please wait…' : authState.mode === 'login' ? `Sign In as ${authState.role === 'admin' ? 'Super Admin' : authState.role[0].toUpperCase() + authState.role.slice(1)}` : 'Create Account & Enter Portal'}
              ${icon('arrowRight', 16)}
            </button>
          </form>

          <div style="display:flex;align-items:center;gap:10px;margin:16px 0;color:var(--text-subtle);font-size:0.76rem;font-weight:600">
            <span style="flex:1;height:1px;background:var(--border)"></span>
            <span>OR</span>
            <span style="flex:1;height:1px;background:var(--border)"></span>
          </div>

          <button type="button" id="btn-google-signin" class="btn btn-secondary btn-block" style="padding:10px;font-weight:600" ${authState.busy || notConfigured ? 'disabled' : ''}>
            ${googleLogoSvg()}
            <span>Continue with Google</span>
          </button>
          <div style="margin-top:6px;text-align:center;font-size:0.71rem;color:var(--text-subtle)">
            Uses Google popup sign-in (auto-redirects in mobile browsers / PWAs if blocked).
          </div>

          <div class="demo-box">
            <div class="demo-box-title">Demo Preview (Offline) — No Setup Needed</div>
            <div class="demo-chips">
              <button type="button" class="demo-chip" data-demo-offline="admin">${icon('shield', 12)} Owner (Admin)</button>
              <button type="button" class="demo-chip" data-demo-offline="teacher">${icon('briefcase', 12)} Teacher</button>
              <button type="button" class="demo-chip" data-demo-offline="pending_teacher">${icon('clock', 12)} Pending Teacher</button>
              <button type="button" class="demo-chip" data-demo-offline="demo_s_1">${icon('graduation', 12)} Student (JEE)</button>
              <button type="button" class="demo-chip" data-demo-offline="demo_s_2">${icon('graduation', 12)} Student (NEET)</button>
            </div>
          </div>

          <div style="margin-top:12px;text-align:center;font-size:0.73rem;color:var(--text-subtle)">
            Firebase project: <code class="inline-code">gurukul-hub-20414</code>
          </div>
        </div>
      </section>
    </div>
  `;

  // Bind mode tabs
  container.querySelectorAll('[data-auth-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authState.mode = btn.dataset.authMode;
      authState.error = '';
      renderAuthPage(container, onSuccess);
    });
  });

  // Bind role selector
  container.querySelectorAll('[data-auth-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authState.role = btn.dataset.authRole;
      authState.error = '';
      renderAuthPage(container, onSuccess);
    });
  });

  const bindVal = (sel, key) => {
    const el = container.querySelector(sel);
    if (!el) return;
    el.addEventListener('input', () => { authState.form[key] = el.value; });
  };
  bindVal('#auth-name', 'name');
  bindVal('#auth-password', 'password');
  bindVal('#auth-phone', 'phone');
  bindVal('#auth-subject', 'subject');

  // Re-evaluate Owner Super Admin tab visibility live when email matches owner email
  const emailEl = container.querySelector('#auth-email');
  emailEl?.addEventListener('input', () => {
    const prevMatch = store.isOwnerEmail(authState.form.email);
    authState.form.email = emailEl.value;
    const nextMatch = store.isOwnerEmail(authState.form.email);
    if (prevMatch !== nextMatch) {
      if (nextMatch) authState.role = 'admin';
      const pos = emailEl.selectionStart;
      renderAuthPage(container, onSuccess);
      const ne = container.querySelector('#auth-email');
      if (ne) { ne.focus(); ne.setSelectionRange(pos, pos); }
    }
  });

  // Live Batch Access Code preview against Firestore batches
  const codeInput = container.querySelector('#auth-batch-code');
  const matchBox = container.querySelector('#batch-match-container');
  if (codeInput && matchBox) {
    codeInput.addEventListener('input', () => {
      const val = codeInput.value.toUpperCase();
      authState.form.batchCode = val;
      const b = store.getBatchByCode(val);
      if (!val.trim()) {
        matchBox.innerHTML = activeBatches.length ? `<span class="field-hint">Active batch codes in Firestore:</span>` : `<span class="field-hint">No batches yet — sign in as Super Admin to create one.</span>`;
      } else if (b) {
        matchBox.innerHTML = `<div class="batch-match-pill valid">${icon('checkCircle', 14)} <span>Matched: ${esc(b.name)}</span></div>`;
      } else {
        matchBox.innerHTML = `<div class="batch-match-pill invalid">${icon('alertTriangle', 14)} <span>No active batch found for "${esc(val)}"</span></div>`;
      }
    });
  }

  container.querySelectorAll('[data-fill-code]').forEach((chip) => {
    chip.addEventListener('click', () => {
      authState.form.batchCode = chip.dataset.fillCode;
      if (codeInput) {
        codeInput.value = chip.dataset.fillCode;
        codeInput.dispatchEvent(new Event('input'));
      }
    });
  });

  // Forgot password
  container.querySelector('#btn-forgot-pw')?.addEventListener('click', async () => {
    const res = await store.sendPasswordReset(authState.form.email);
    if (res.ok) showToast('Password reset email sent! Check your inbox.', 'success');
    else showToast(res.error, 'error');
  });

  // Google Sign-In
  container.querySelector('#btn-google-signin')?.addEventListener('click', async () => {
    authState.busy = true;
    authState.error = '';
    renderAuthPage(container, onSuccess);
    const res = await store.signInWithGoogle({
      role: authState.role,
      batchCode: authState.form.batchCode,
      isSignupFlow: authState.mode === 'signup',
    });
    authState.busy = false;
    if (!res.ok) {
      authState.error = res.error;
      renderAuthPage(container, onSuccess);
      return;
    }
    showToast(`Signed in as ${res.user.name}!`, 'success');
    onSuccess(res.user);
  });

  // Demo Preview (Offline) buttons — graceful in-memory fallback without requiring Firebase keys
  container.querySelectorAll('[data-demo-offline]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = store.enterDemoMode(btn.dataset.demoOffline);
      if (res.ok) {
        showToast(`Demo Preview (Offline): ${res.user.name}`, 'info');
        onSuccess(res.user);
      }
    });
  });

  // Email/Password submit
  container.querySelector('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    authState.busy = true;
    authState.error = '';
    renderAuthPage(container, onSuccess);

    let res;
    if (authState.mode === 'login') {
      res = await store.login({
        role: authState.role,
        email: authState.form.email,
        password: authState.form.password,
        batchCode: authState.form.batchCode,
      });
    } else {
      res = await store.signup({
        role: authState.role,
        name: authState.form.name,
        email: authState.form.email,
        password: authState.form.password,
        phone: authState.form.phone,
        batchCode: authState.form.batchCode,
        subjects: [authState.form.subject],
      });
    }
    authState.busy = false;
    if (!res.ok) {
      authState.error = res.error;
      renderAuthPage(container, onSuccess);
      return;
    }
    showToast(authState.mode === 'login' ? `Welcome back, ${res.user.name}!` : `Account created! Welcome, ${res.user.name}.`, 'success');
    onSuccess(res.user);
  });
}
