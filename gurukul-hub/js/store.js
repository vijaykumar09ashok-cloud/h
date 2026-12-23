// Central reactive Firebase Auth + Cloud Firestore real-time store for Gurukul Hub
// Zero localStorage! All batches, access codes, notes, notices, Ask Sir threads,
// settings, and AI doubt histories sync in real time across devices.
import {
  auth,
  db,
  googleProvider,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  signOut,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  increment,
  writeBatch,
} from './firebase.js';
import { uid, generateAccessCode } from './utils.js';

export const OWNER_ADMIN_EMAIL = 'vijaykumar.09.ashok@gmail.com';

const DEFAULT_SETTINGS = {
  instituteName: 'Gurukul Hub Academy',
  tagline: 'Where Discipline Meets Excellence',
  session: '2026–27',
  email: 'support@gurukulhub.in',
  phone: '+91 98201 44510',
  address: '14 Knowledge Park, Sector 18, Pune, Maharashtra',
  allowStudentSignup: true,
  enableAiSolver: true,
  globalAlertBanner: '',
};

const hAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const dAgo = (d) => new Date(Date.now() - d * 24 * 3600 * 1000).toISOString();
const dAhead = (d) => new Date(Date.now() + d * 24 * 3600 * 1000).toISOString();

function createStarterCatalog(creatorUid = 'system') {
  return {
    settings: { ...DEFAULT_SETTINGS },
    batches: [
      {
        id: 'batch_jee_apex',
        name: 'JEE Apex 2027 (Morning)',
        code: 'JEE-APEX-27',
        stream: 'JEE Main & Advanced',
        classLevel: 'Class 12',
        schedule: 'Mon–Sat • 7:00 AM – 10:30 AM',
        room: 'Hall A (Floor 2)',
        subjects: ['Physics', 'Chemistry', 'Mathematics'],
        active: true,
        createdAt: dAgo(30),
      },
      {
        id: 'batch_neet_sankalp',
        name: 'NEET Sankalp 2027',
        code: 'NEET-SANK-27',
        stream: 'NEET UG Medical',
        classLevel: 'Class 12',
        schedule: 'Mon–Sat • 8:00 AM – 11:30 AM',
        room: 'Hall B (Floor 2)',
        subjects: ['Physics', 'Chemistry', 'Biology'],
        active: true,
        createdAt: dAgo(28),
      },
      {
        id: 'batch_found_10',
        name: 'Foundation Class 10 (A)',
        code: 'FOUND-10-A',
        stream: 'CBSE Boards + Olympiad',
        classLevel: 'Class 10',
        schedule: 'Mon–Fri • 4:30 PM – 7:00 PM',
        room: 'Room 104',
        subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology'],
        active: true,
        createdAt: dAgo(25),
      },
      {
        id: 'batch_jee_drop',
        name: 'JEE Achievers Dropper',
        code: 'JEE-DROP-27',
        stream: 'JEE Rank Booster',
        classLevel: 'Dropper',
        schedule: 'Mon–Sat • 11:00 AM – 3:00 PM',
        room: 'Hall C (Floor 3)',
        subjects: ['Physics', 'Chemistry', 'Mathematics'],
        active: true,
        createdAt: dAgo(20),
      },
    ],
    notes: [
      {
        id: 'note_electrostatics',
        title: 'Electrostatics — Complete Lecture Notes & Gauss Law',
        type: 'Study Notes',
        batchId: 'batch_jee_apex',
        subject: 'Physics',
        chapter: 'Chapter 1: Electrostatics',
        year: '2026',
        uploadedBy: creatorUid,
        description: 'Covers Coulomb law, electric field lines, dipole torque, flux, and 8 solved Gauss Law applications for JEE Main & Advanced.',
        fileName: 'Electrostatics_Gauss_Law_Notes.pdf',
        fileSize: '2.4 MB',
        fileType: 'application/pdf',
        downloads: 12,
        createdAt: hAgo(6),
        content: `## Section 1: Coulomb's Law & Superposition
- **F = k · |q1 · q2| / r²**, where **k = 1 / (4πε₀) ≈ 9 × 10⁹ N·m²/C²**.
- Electric field: **E = F / q₀**. Dipole moment: **p = q · (2a)**.

## Section 2: Gauss's Law Applications
**∮ E · dA = q_enclosed / ε₀**
1. Infinite line charge: **E = λ / (2πε₀r)**
2. Infinite thin sheet: **E = σ / (2ε₀)**
3. Conducting sheet: **E = σ / ε₀**
4. Solid sphere inside (r < R): **E = kQr / R³**`,
      },
      {
        id: 'note_rotational_pyq',
        title: 'JEE Main 2021–2025 PYQ Booklet: Rotational Mechanics',
        type: 'PYQ Paper',
        batchId: 'batch_jee_apex',
        subject: 'Physics',
        chapter: 'Rotational Motion',
        year: '2025',
        uploadedBy: creatorUid,
        description: 'Curated Previous Year Questions from JEE Main with hints and complete answer key.',
        fileName: 'JEE_PYQ_Rotational_Mechanics.pdf',
        fileSize: '3.1 MB',
        fileType: 'application/pdf',
        downloads: 18,
        createdAt: dAgo(1),
        content: `## Key Formulas
- Solid Sphere MI: **(2/5)MR²** | Disc: **(1/2)MR²** | Ring: **MR²**
- Pure Rolling on Incline: **a = g sinθ / (1 + I/MR²)**

## Selected PYQs
Q1. (JEE Main 2025) Solid sphere rolls down 30° incline without slipping. Find acceleration (g = 10 m/s²). → **25/7 m/s²**
Q2. (JEE Main 2022) Ratio of K_rot to K_total for rolling solid cylinder? → **1 : 3**`,
      },
      {
        id: 'note_neet_neural',
        title: 'Human Physiology: Neural Control & Coordination Notes',
        type: 'Study Notes',
        batchId: 'batch_neet_sankalp',
        subject: 'Biology',
        chapter: 'NCERT Unit 5: Human Physiology',
        year: '2026',
        uploadedBy: creatorUid,
        description: 'Line-by-line NCERT summary highlighting resting potential, action potential, synapse, and brain regions.',
        fileName: 'NEET_Neural_Control_Notes.pdf',
        fileSize: '2.9 MB',
        fileType: 'application/pdf',
        downloads: 15,
        createdAt: hAgo(14),
        content: `## Neuron & Nerve Impulse
- Resting potential: **-70 mV** (Na⁺/K⁺ pump: **3 Na⁺ out, 2 K⁺ in**).
- Action potential peak: **+30 to +40 mV** via voltage-gated Na⁺ influx.
- **Hypothalamus**: Thermoregulation, hunger, thirst, circadian rhythm.`,
      },
      {
        id: 'note_class10_quad',
        title: 'Class 10 Quadratic Equations — Board + Olympiad Sheet',
        type: 'Study Notes',
        batchId: 'batch_found_10',
        subject: 'Mathematics',
        chapter: 'Chapter 4: Quadratic Equations',
        year: '2026',
        uploadedBy: creatorUid,
        description: 'Complete NCERT theory, discriminant table, and practice questions with answers.',
        fileName: 'Class10_Quadratic_Equations.pdf',
        fileSize: '1.3 MB',
        fileType: 'application/pdf',
        downloads: 9,
        createdAt: dAgo(2),
        content: `## Quadratic Formula
For **ax² + bx + c = 0**: **x = (-b ± √(b² - 4ac)) / (2a)**
- Sum of roots: **-b/a** | Product: **c/a**`,
      },
    ],
    notices: [
      {
        id: 'not_welcome',
        title: 'Welcome to Gurukul Hub Live Portal (Cloud Sync Active)',
        body: 'All batches, study notes, PYQs, live notices, and Ask Sir messages now sync in real time via Firebase Cloud Firestore. Check this board daily for closures, extra classes, and exam schedules.',
        category: 'General',
        priority: 'important',
        batchId: 'all',
        pinned: true,
        postedBy: creatorUid,
        expiresAt: dAhead(14),
        createdAt: hAgo(1),
        readBy: [],
      },
      {
        id: 'not_mock_test',
        title: 'Grand Mock Test #01 — Reporting 8:30 AM',
        body: 'Full part-syllabus mock test begins sharply at 9:00 AM. Carry your institute ID card and admit slip. Scorecards will be published on the same evening.',
        category: 'Exam Update',
        priority: 'urgent',
        batchId: 'all',
        pinned: true,
        postedBy: creatorUid,
        expiresAt: dAhead(7),
        createdAt: hAgo(4),
        readBy: [],
      },
    ],
  };
}

function friendlyAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Switch to Log In (or use Google Sign-In).';
  }
  if (code === 'auth/weak-password') return 'Password must be at least 6 characters.';
  if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
  if (code === 'auth/popup-closed-by-user') return 'Google Sign-In popup was closed before completing sign-in.';
  if (code === 'auth/popup-blocked') return 'Popup was blocked by the browser. Redirecting to Google Sign-In…';
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method is disabled in Firebase Console. Enable Email/Password and Google under Authentication → Sign-in method.';
  }
  if (code === 'permission-denied') {
    return 'Firestore permission denied. Check your Firestore Security Rules in Firebase Console.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

class GurukulStore {
  constructor() {
    this.listeners = new Set();
    this.authReady = false;
    this.demoMode = false;
    this.configured = isFirebaseConfigured();
    this.publicUnsubs = [];
    this.userUnsubs = [];
    this.state = {
      settings: { ...DEFAULT_SETTINGS },
      batches: [],
      users: [],
      notes: [],
      notices: [],
      threads: [],
      aiChats: {}, // keyed by userId
      activities: [],
      session: {
        currentUserId: null,
      },
      pendingGoogleUser: null, // used when a brand-new Google user needs to supply Batch Access Code
    };

    if (this.configured) {
      this._initFirebase();
    } else {
      this.authReady = true;
    }
  }

  _initFirebase() {
    // 1. Subscribe to public catalog (batches + institute settings) so Login/Sign-Up can validate codes live
    try {
      this.publicUnsubs.push(
        onSnapshot(
          doc(db, 'settings', 'institute'),
          (snap) => {
            if (snap.exists()) {
              this.state.settings = { ...DEFAULT_SETTINGS, ...snap.data() };
              this.emit();
            }
          },
          (err) => console.warn('Settings listener warning:', err.message)
        )
      );

      this.publicUnsubs.push(
        onSnapshot(
          collection(db, 'batches'),
          (snap) => {
            this.state.batches = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
            this.emit();
          },
          (err) => console.warn('Batches listener warning:', err.message)
        )
      );
    } catch (e) {
      console.warn('Could not attach public Firestore listeners:', e);
    }

    // Handle redirect result if mobile browser / APK used signInWithRedirect
    getRedirectResult(auth).catch((e) => {
      if (e?.code) console.warn('Redirect sign-in note:', e.code);
    });

    // 2. Single source of truth for signed-in user: Firebase Auth
    onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        this._clearUserListeners();
        this.state.session.currentUserId = null;
        this.state.notes = [];
        this.state.notices = [];
        this.state.threads = [];
        this.state.activities = [];
        this.state.users = [];
        this.authReady = true;
        this.emit();
        return;
      }

      try {
        const profile = await this._loadProfile(fbUser.uid);
        if (profile) {
          this.state.session.currentUserId = profile.id;
          this.state.pendingGoogleUser = null;
          this._upsertLocalUser(profile);
          this._attachUserListeners(profile);
        } else {
          // Brand-new Google user who still needs role/batch code selection
          this.state.session.currentUserId = null;
          this.state.pendingGoogleUser = {
            uid: fbUser.uid,
            email: fbUser.email || '',
            name: fbUser.displayName || (fbUser.email || '').split('@')[0] || 'User',
            photoURL: fbUser.photoURL || '',
          };
        }
      } catch (e) {
        console.error('Error loading user profile:', e);
      } finally {
        this.authReady = true;
        this.emit();
      }
    });
  }

  _clearUserListeners() {
    this.userUnsubs.forEach((unsub) => {
      try { unsub(); } catch {}
    });
    this.userUnsubs = [];
  }

  _upsertLocalUser(u) {
    const idx = this.state.users.findIndex((x) => x.id === u.id);
    if (idx >= 0) this.state.users[idx] = { ...this.state.users[idx], ...u };
    else this.state.users.push(u);
  }

  async _loadProfile(uidStr) {
    const snap = await getDoc(doc(db, 'users', uidStr));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  }

  async _findPreRegisteredByEmail(email) {
    const norm = String(email || '').trim().toLowerCase();
    if (!norm) return null;
    try {
      const q = query(collection(db, 'users'), where('email', '==', norm));
      const snap = await getDocs(q);
      const match = snap.docs.find((d) => !d.data().authLinked);
      if (match) return { id: match.id, ...match.data() };
    } catch (e) {
      console.warn('Pre-registered lookup skipped:', e.message);
    }
    return null;
  }

  _attachUserListeners(user) {
    this._clearUserListeners();

    // Always keep user's own profile synced so approval/block changes apply live!
    const onErr = (label) => (err) => console.warn(`Firestore [${label}] listener:`, err.message);
    this.userUnsubs.push(
      onSnapshot(doc(db, 'users', user.id), (snap) => {
        if (snap.exists()) {
          const updated = { id: snap.id, ...snap.data() };
          this._upsertLocalUser(updated);
          // If an unapproved/blocked teacher gets approved live, reload full listeners
          const wasBlocked = user.role === 'teacher' && (!user.approved || user.status !== 'active');
          const nowOk = updated.role === 'teacher' && updated.approved === true && updated.status === 'active';
          if (wasBlocked && nowOk) {
            this._attachUserListeners(updated);
          }
          this.emit();
        }
      }, onErr('self-user'))
    );

    // Restrict unapproved/blocked teachers and blocked students from loading any batch data
    if (!this.isUserApprovedAndActive(user)) {
      this.state.notes = [];
      this.state.notices = [];
      this.state.threads = [];
      this.state.activities = [];
      return;
    }

    // Users collection (scoped by role)
    if (user.role === 'admin' || user.role === 'teacher') {
      this.userUnsubs.push(
        onSnapshot(collection(db, 'users'), (snap) => {
          this.state.users = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          this.emit();
        }, onErr('users'))
      );
    } else {
      // Student listens to own profile + approved teachers list
      this.userUnsubs.push(
        onSnapshot(query(collection(db, 'users'), where('role', '==', 'teacher')), (snap) => {
          const others = this.state.users.filter((u) => u.id === user.id || u.role !== 'teacher');
          const teachers = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((t) => t.approved !== false && t.status !== 'blocked');
          this.state.users = [...others.filter((o) => !teachers.some((t) => t.id === o.id)), ...teachers];
          this.emit();
        }, onErr('teachers'))
      );
    }

    // Notes & PYQ Vault
    const notesRef = user.role === 'student' && user.batchId
      ? query(collection(db, 'notes'), where('batchId', '==', user.batchId))
      : collection(db, 'notes');
    this.userUnsubs.push(
      onSnapshot(notesRef, (snap) => {
        this.state.notes = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        this.emit();
      }, onErr('notes'))
    );

    // Live Notices
    const noticesRef = user.role === 'student' && user.batchId
      ? query(collection(db, 'notices'), where('batchId', 'in', ['all', user.batchId]))
      : collection(db, 'notices');
    this.userUnsubs.push(
      onSnapshot(noticesRef, (snap) => {
        this.state.notices = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        this.emit();
      }, onErr('notices'))
    );

    // Ask Sir Threads
    const threadsRef =
      user.role === 'student'
        ? query(collection(db, 'threads'), where('studentId', '==', user.id))
        : user.role === 'teacher'
        ? query(collection(db, 'threads'), where('teacherId', '==', user.id))
        : collection(db, 'threads');
    this.userUnsubs.push(
      onSnapshot(threadsRef, (snap) => {
        this.state.threads = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        this.emit();
      }, onErr('threads'))
    );

    // AI Doubt Solver history (per user subcollection)
    this.userUnsubs.push(
      onSnapshot(collection(db, 'users', user.id, 'aiChats'), (snap) => {
        this.state.aiChats[user.id] = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        this.emit();
      }, onErr('aiChats'))
    );

    // Activities (Admin only)
    if (user.role === 'admin') {
      this.userUnsubs.push(
        onSnapshot(collection(db, 'activities'), (snap) => {
          this.state.activities = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
            .slice(0, 40);
          this.emit();
        }, onErr('activities'))
      );
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.listeners.forEach((fn) => {
      try { fn(this.state); } catch (e) { console.error('Store listener error:', e); }
    });
  }

  logActivity(text, type = 'info') {
    if (!this.configured) return;
    const act = { id: uid('act'), text, time: new Date().toISOString(), type };
    setDoc(doc(db, 'activities', act.id), act).catch((e) => console.warn('Activity log error:', e.message));
  }

  // ---- Lookup Helpers ----
  getCurrentUser() {
    if (!this.state.session?.currentUserId) return null;
    return this.state.users.find((u) => u.id === this.state.session.currentUserId) || null;
  }

  getBatch(id) {
    return this.state.batches.find((b) => b.id === id) || null;
  }

  getBatchByCode(code) {
    const norm = String(code || '').trim().toUpperCase();
    if (!norm) return null;
    return this.state.batches.find((b) => String(b.code || '').toUpperCase() === norm && b.active !== false) || null;
  }

  getUser(id) {
    return this.state.users.find((u) => u.id === id) || null;
  }

  isOwnerEmail(email) {
    return String(email || '').trim().toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
  }

  isUserBlocked(user) {
    if (!user) return false;
    return user.status === 'blocked' || user.status === 'suspended';
  }

  isTeacherPending(user) {
    if (!user || user.role !== 'teacher') return false;
    return user.approved !== true || user.status === 'pending';
  }

  isUserApprovedAndActive(user) {
    if (!user) return false;
    if (this.isUserBlocked(user)) return false;
    if (user.role === 'teacher' && user.approved !== true) return false;
    return true;
  }

  canUserUpload(user) {
    if (!user || !this.isUserApprovedAndActive(user)) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'teacher') return user.permissions?.canUpload !== false;
    return false;
  }

  canUserPostNotices(user) {
    if (!user || !this.isUserApprovedAndActive(user)) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'teacher') return user.permissions?.canPostNotices !== false;
    return false;
  }

  // ---- Firebase Authentication ----
  async login({ role, email, password, batchCode }) {
    if (!this.configured) {
      return { ok: false, error: 'Firebase is not configured yet. Paste your config in js/firebase-config.js first.' };
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, String(email || '').trim(), password);
      let profile = await this._loadProfile(cred.user.uid);

      // If no profile exists yet (e.g. account created directly in Firebase Auth Console), check pre-registered email or create from form
      if (!profile) {
        const pre = await this._findPreRegisteredByEmail(cred.user.email);
        if (pre) {
          profile = { ...pre, id: cred.user.uid, authLinked: true };
          await setDoc(doc(db, 'users', cred.user.uid), profile);
          if (pre.id !== cred.user.uid) deleteDoc(doc(db, 'users', pre.id)).catch(() => {});
        } else {
          await signOut(auth);
          return { ok: false, error: 'No Gurukul Hub profile found for this account. Please use Sign Up to choose your role and batch.' };
        }
      }

      if (role === 'admin' && !this.isOwnerEmail(cred.user.email)) {
        await signOut(auth);
        return { ok: false, error: `Super Admin access is strictly restricted to the institute owner (${OWNER_ADMIN_EMAIL}).` };
      }

      if (profile.role === 'admin' && !this.isOwnerEmail(profile.email)) {
        await signOut(auth);
        return { ok: false, error: 'Super Admin access is strictly restricted to the institute owner.' };
      }

      if (this.isUserBlocked(profile) && profile.role === 'student') {
        await signOut(auth);
        return { ok: false, error: 'Your account has been blocked by the Super Admin. Contact the institute.' };
      }

      if (profile.role !== role) {
        await signOut(auth);
        return { ok: false, error: `This account is registered as "${profile.role}". Please select the matching role tab.` };
      }

      if (profile.role === 'student') {
        const batch = this.getBatchByCode(batchCode);
        if (!batch) {
          await signOut(auth);
          return { ok: false, error: 'Invalid or inactive Batch Access Code. Please verify your batch code with your teacher.' };
        }
        if (profile.batchId !== batch.id) {
          const assigned = this.getBatch(profile.batchId);
          await signOut(auth);
          return { ok: false, error: `This Batch Access Code does not match your enrolled batch (${assigned?.name || 'Unassigned'}).` };
        }
      }

      this.state.session.currentUserId = profile.id;
      this._upsertLocalUser(profile);
      this._attachUserListeners(profile);
      this.emit();
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async signup({ role, name, email, password, phone, batchCode, subjects }) {
    if (!this.configured) {
      return { ok: false, error: 'Firebase is not configured yet. Paste your config in js/firebase-config.js first.' };
    }
    if (role === 'admin' && !this.isOwnerEmail(normEmail)) {
      return { ok: false, error: `Only the institute owner (${OWNER_ADMIN_EMAIL}) can sign up as Super Admin.` };
    }
    if (role === 'student' && this.state.settings.allowStudentSignup === false) {
      return { ok: false, error: 'Student self-registration is currently disabled by the institute admin.' };
    }
    const cleanName = String(name || '').trim();
    const normEmail = String(email || '').trim().toLowerCase();
    if (!cleanName || cleanName.length < 2) return { ok: false, error: 'Please enter your full name.' };
    if (!normEmail || !normEmail.includes('@')) return { ok: false, error: 'Please enter a valid email address.' };
    if (!password || password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

    // Validate batch code before creating Auth user for students
    if (role === 'admin' && !this.isOwnerEmail(pending.email)) {
      return { ok: false, error: `Super Admin access is strictly restricted to the institute owner (${OWNER_ADMIN_EMAIL}).` };
    }
    let matchedBatch = null;
    if (role === 'student') {
      matchedBatch = this.getBatchByCode(batchCode);
      if (!matchedBatch) {
        return {
          ok: false,
          error: this.state.batches.length
            ? 'Please enter a valid active Batch Access Code to join your batch.'
            : 'No batches exist yet in Firestore. Have a Super Admin create a batch (or click Seed Sample Data) first.',
        };
      }
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, normEmail, password);
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});

      const pre = await this._findPreRegisteredByEmail(normEmail);
      const profile = this._buildProfileObj({
        uid: cred.user.uid,
        role: pre?.role || role,
        name: pre?.name || cleanName,
        email: normEmail,
        phone: pre?.phone || String(phone || '').trim() || '+91 —',
        batch: matchedBatch,
        pre,
        subjects,
      });

      await setDoc(doc(db, 'users', cred.user.uid), profile);
      if (pre && pre.id !== cred.user.uid) {
        deleteDoc(doc(db, 'users', pre.id)).catch(() => {});
      }

      this.logActivity(`${profile.name} joined as ${profile.role}${matchedBatch ? ` (${matchedBatch.name})` : ''}`, 'user');
      this.state.session.currentUserId = profile.id;
      this._upsertLocalUser(profile);
      this._attachUserListeners(profile);
      this.emit();
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async signInWithGoogle({ role, batchCode, isSignupFlow = false }) {
    if (!this.configured) {
      return { ok: false, error: 'Firebase is not configured yet. Paste your config in js/firebase-config.js first.' };
    }
    try {
      let cred;
      try {
        cred = await signInWithPopup(auth, googleProvider);
      } catch (popupErr) {
        if (popupErr?.code === 'auth/popup-blocked') {
          await signInWithRedirect(auth, googleProvider);
          return { ok: false, error: 'Redirecting to Google Sign-In…' };
        }
        throw popupErr;
      }

      const fbUser = cred.user;
      let profile = await this._loadProfile(fbUser.uid);

      if (!profile) {
        // Check if admin pre-registered this email
        const pre = await this._findPreRegisteredByEmail(fbUser.email);
        const effectiveRole = this.isOwnerEmail(fbUser.email) ? 'admin' : (pre?.role || role || 'student');
        if (effectiveRole === 'admin' && !this.isOwnerEmail(fbUser.email)) {
          await signOut(auth);
          return { ok: false, error: `Super Admin access is strictly restricted to the institute owner (${OWNER_ADMIN_EMAIL}).` };
        }

        if (effectiveRole === 'student' && !pre?.batchId) {
          const matchedBatch = this.getBatchByCode(batchCode);
          if (!matchedBatch) {
            // Keep Firebase Auth session open & ask user to enter Batch Access Code
            this.state.pendingGoogleUser = {
              uid: fbUser.uid,
              email: fbUser.email || '',
              name: fbUser.displayName || (fbUser.email || '').split('@')[0] || 'Student',
              photoURL: fbUser.photoURL || '',
            };
            this.emit();
            return {
              ok: false,
              needsBatchCode: true,
              error: this.state.batches.length
                ? 'Welcome! Please enter your Batch Access Code below to finish Google Sign-In.'
                : 'No batches exist yet in Firestore. Sign in as Super Admin first to create a batch or seed sample data.',
            };
          }
          profile = this._buildProfileObj({
            uid: fbUser.uid,
            role: 'student',
            name: fbUser.displayName || (fbUser.email || '').split('@')[0],
            email: (fbUser.email || '').toLowerCase(),
            phone: '+91 —',
            batch: matchedBatch,
            pre,
          });
        } else {
          profile = this._buildProfileObj({
            uid: fbUser.uid,
            role: effectiveRole,
            name: pre?.name || fbUser.displayName || (fbUser.email || '').split('@')[0],
            email: (fbUser.email || '').toLowerCase(),
            phone: pre?.phone || '+91 —',
            batch: pre?.batchId ? this.getBatch(pre.batchId) : null,
            pre,
            subjects: pre?.subjects || ['General'],
          });
        }

        await setDoc(doc(db, 'users', fbUser.uid), profile);
        if (pre && pre.id !== fbUser.uid) {
          deleteDoc(doc(db, 'users', pre.id)).catch(() => {});
        }
        this.logActivity(`${profile.name} signed up with Google (${profile.role})`, 'user');
      } else {
        if (profile.status === 'suspended') {
          await signOut(auth);
          return { ok: false, error: 'This account has been suspended. Contact the Institute Admin.' };
        }
        if (profile.role === 'student' && batchCode && !isSignupFlow) {
          const matchedBatch = this.getBatchByCode(batchCode);
          if (matchedBatch && profile.batchId && profile.batchId !== matchedBatch.id) {
            const assigned = this.getBatch(profile.batchId);
            await signOut(auth);
            return { ok: false, error: `That Batch Access Code does not match your enrolled batch (${assigned?.name || 'Unassigned'}).` };
          }
        }
      }

      this.state.pendingGoogleUser = null;
      this.state.session.currentUserId = profile.id;
      this._upsertLocalUser(profile);
      this._attachUserListeners(profile);
      this.emit();
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async completePendingGoogleProfile({ role, batchCode, subjects }) {
    const pending = this.state.pendingGoogleUser;
    if (!pending) return { ok: false, error: 'No pending Google sign-in found.' };
    if (role === 'admin' && !this.isOwnerEmail(pending.email)) {
      return { ok: false, error: `Super Admin access is strictly restricted to the institute owner (${OWNER_ADMIN_EMAIL}).` };
    }
    let matchedBatch = null;
    if (role === 'student') {
      matchedBatch = this.getBatchByCode(batchCode);
      if (!matchedBatch) return { ok: false, error: 'Please enter a valid active Batch Access Code.' };
    }
    try {
      const profile = this._buildProfileObj({
        uid: pending.uid,
        role,
        name: pending.name,
        email: pending.email.toLowerCase(),
        phone: '+91 —',
        batch: matchedBatch,
        subjects,
      });
      await setDoc(doc(db, 'users', pending.uid), profile);
      this.logActivity(`${profile.name} completed Google onboarding (${profile.role})`, 'user');
      this.state.pendingGoogleUser = null;
      this.state.session.currentUserId = profile.id;
      this._upsertLocalUser(profile);
      this._attachUserListeners(profile);
      this.emit();
      return { ok: true, user: profile };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  async sendPasswordReset(email) {
    if (!this.configured) return { ok: false, error: 'Firebase is not configured yet.' };
    const clean = String(email || '').trim();
    if (!clean) return { ok: false, error: 'Enter your email address first.' };
    try {
      await sendPasswordResetEmail(auth, clean);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }

  _buildProfileObj({ uid: userUid, role, name, email, phone, batch, pre, subjects }) {
    const base = {
      id: userUid,
      role,
      name,
      email,
      phone: phone || '+91 —',
      status: pre?.status || 'active',
      authLinked: true,
      createdAt: pre?.createdAt || new Date().toISOString(),
    };
    if (role === 'student') {
      base.batchId = pre?.batchId || batch?.id || '';
      const prefix = batch?.code ? batch.code.split('-')[0].slice(0, 3) : 'STU';
      base.rollNo = pre?.rollNo || `GH-${prefix}-${Math.floor(100 + Math.random() * 899)}`;
    } else if (role === 'teacher') {
      base.subjects = pre?.subjects?.length ? pre.subjects : (subjects?.length ? subjects : ['General']);
      base.batchIds = pre?.batchIds?.length ? pre.batchIds : [];
      base.experience = pre?.experience || 'Faculty Member';
      // New self-registered teachers require Super Admin approval
      base.approved = pre ? (pre.approved !== false) : false;
      base.status = pre ? (pre.status || 'active') : 'pending';
      base.permissions = pre?.permissions || { canUpload: true, canPostNotices: true };
    } else {
      base.designation = pre?.designation || 'Founder & Owner';
      base.approved = true;
      base.status = 'active';
    }
    return base;
  }

  isDemoMode() {
    return this.demoMode;
  }

  _canWriteCloud() {
    return this.configured && !this.demoMode && Boolean(db);
  }

  enterDemoMode(roleOrId = 'student') {
    this._clearUserListeners();
    this.demoMode = true;
    this.authReady = true;

    const starter = createStarterCatalog('demo_t_1');
    const demoUsers = [
      { id: 'demo_admin_1', role: 'admin', name: 'Vijay Kumar (Owner)', email: OWNER_ADMIN_EMAIL, phone: '+91 98201 44510', designation: 'Founder & Owner', status: 'active', approved: true, createdAt: dAgo(120) },
      { id: 'demo_t_1', role: 'teacher', name: 'Prof. Vikram Verma', email: 'vikram@gurukulhub.in', phone: '+91 98210 11223', subjects: ['Physics'], batchIds: ['batch_jee_apex', 'batch_jee_drop', 'batch_found_10'], experience: '14 yrs • Ex-IIT Delhi', status: 'active', approved: true, permissions: { canUpload: true, canPostNotices: true }, createdAt: dAgo(110) },
      { id: 'demo_t_2', role: 'teacher', name: 'Dr. Ananya Nair', email: 'ananya@gurukulhub.in', phone: '+91 98210 22334', subjects: ['Chemistry'], batchIds: ['batch_jee_apex', 'batch_neet_sankalp', 'batch_jee_drop'], experience: '11 yrs • PhD Organic Chem', status: 'active', approved: true, permissions: { canUpload: true, canPostNotices: false }, createdAt: dAgo(105) },
      { id: 'demo_t_pending', role: 'teacher', name: 'Prof. Rahul Deshmukh', email: 'rahul.new@gurukulhub.in', phone: '+91 98210 33445', subjects: ['Mathematics'], batchIds: [], experience: '6 yrs • NIT Nagpur', status: 'pending', approved: false, permissions: { canUpload: true, canPostNotices: true }, createdAt: hAgo(3) },
      { id: 'demo_s_1', role: 'student', name: 'Aarav Patel', email: 'aarav@student.in', phone: '+91 97650 10001', batchId: 'batch_jee_apex', rollNo: 'GH-27-001', status: 'active', createdAt: dAgo(60) },
      { id: 'demo_s_2', role: 'student', name: 'Diya Gupta', email: 'diya@student.in', phone: '+91 97650 10002', batchId: 'batch_neet_sankalp', rollNo: 'GH-27-014', status: 'active', createdAt: dAgo(58) },
    ];
    const target =
      demoUsers.find((u) => u.id === roleOrId) ||
      (roleOrId === 'admin' ? demoUsers[0] : roleOrId === 'teacher' ? demoUsers[1] : roleOrId === 'pending_teacher' ? demoUsers[3] : demoUsers[4]);

    this.state = {
      settings: { ...starter.settings },
      batches: starter.batches,
      users: demoUsers,
      notes: starter.notes,
      notices: starter.notices,
      threads: [
        {
          id: 'demo_thr_1',
          studentId: 'demo_s_1',
          teacherId: 'demo_t_1',
          batchId: 'batch_jee_apex',
          subject: 'Physics',
          topic: 'Gauss Law with cavity inside a solid sphere',
          status: 'replied',
          unreadForStudent: true,
          unreadForTeacher: false,
          updatedAt: hAgo(2),
          messages: [
            { id: 'dm_1', senderId: 'demo_s_1', senderRole: 'student', text: 'Good evening Sir! Why is the electric field inside an off-center spherical cavity uniform?', createdAt: hAgo(4) },
            { id: 'dm_2', senderId: 'demo_t_1', senderRole: 'teacher', text: 'Superposition! Treat it as a full sphere (+ρ) plus a smaller sphere (-ρ). At any point inside, E = (ρ/3ε₀)(r₁ - r₂), which is constant!', createdAt: hAgo(2) },
          ],
        },
        {
          id: 'demo_thr_2',
          studentId: 'demo_s_1',
          teacherId: 'demo_t_2',
          batchId: 'batch_jee_apex',
          subject: 'Chemistry',
          topic: 'SN1 vs E1 competition in tertiary halides',
          status: 'pending',
          unreadForStudent: false,
          unreadForTeacher: true,
          updatedAt: hAgo(1),
          messages: [
            { id: 'dm_3', senderId: 'demo_s_1', senderRole: 'student', text: 'Ma’am, when tert-butyl bromide is heated with aqueous ethanol, does SN1 or E1 dominate?', createdAt: hAgo(1) },
          ],
        },
      ],
      aiChats: {},
      activities: [
        { id: 'demo_act_1', text: 'Demo Preview (Offline) active — changes stay in memory only', time: new Date().toISOString(), type: 'notice' },
        { id: 'demo_act_2', text: 'Prof. Vikram Verma uploaded Electrostatics Lecture Notes (PDF)', time: hAgo(6), type: 'vault' },
      ],
      session: { currentUserId: target.id },
      pendingGoogleUser: null,
    };
    this.emit();
    return { ok: true, user: target };
  }

  switchDemoUser(userId) {
    if (!this.demoMode) return false;
    const u = this.state.users.find((x) => x.id === userId);
    if (!u) return false;
    this.state.session.currentUserId = u.id;
    this.emit();
    return true;
  }

  async logout() {
    this._clearUserListeners();
    this.state.pendingGoogleUser = null;
    this.state.session.currentUserId = null;
    if (this.demoMode) {
      this.demoMode = false;
      this.state.batches = [];
      this.state.users = [];
      this.state.notes = [];
      this.state.notices = [];
      this.state.threads = [];
      this.state.activities = [];
      this.emit();
      return;
    }
    if (this.configured && auth) {
      await signOut(auth).catch((e) => console.warn('Sign out note:', e));
    }
    this.emit();
  }

  // ---- Access Scoping Helpers ----
  getVisibleBatches(user) {
    if (!user) return [];
    if (user.role === 'admin') return this.state.batches;
    if (user.role === 'teacher') {
      return this.state.batches.filter((b) => (user.batchIds || []).includes(b.id));
    }
    const b = this.getBatch(user.batchId);
    return b ? [b] : [];
  }

  getVisibleNotes(user) {
    if (!user) return [];
    if (user.role === 'admin') return [...this.state.notes].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (user.role === 'teacher') {
      const allowed = new Set(user.batchIds || []);
      return this.state.notes
        .filter((n) => allowed.has(n.batchId) || n.uploadedBy === user.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return this.state.notes
      .filter((n) => n.batchId === user.batchId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  getVisibleNotices(user) {
    if (!user) return [];
    let list = this.state.notices;
    if (user.role === 'student') {
      list = list.filter((n) => n.batchId === 'all' || n.batchId === user.batchId);
    } else if (user.role === 'teacher') {
      const allowed = new Set(user.batchIds || []);
      list = list.filter((n) => n.batchId === 'all' || allowed.has(n.batchId) || n.postedBy === user.id);
    }
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const pOrder = { urgent: 0, important: 1, info: 2 };
      if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  getUnreadNoticeCount(user) {
    if (!user) return 0;
    return this.getVisibleNotices(user).filter((n) => !(n.readBy || []).includes(user.id)).length;
  }

  getVisibleThreads(user) {
    if (!user) return [];
    let list = this.state.threads;
    if (user.role === 'student') list = list.filter((t) => t.studentId === user.id);
    else if (user.role === 'teacher') list = list.filter((t) => t.teacherId === user.id);
    return [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  getUnreadInboxCount(user) {
    if (!user) return 0;
    const threads = this.getVisibleThreads(user);
    if (user.role === 'student') return threads.filter((t) => t.unreadForStudent).length;
    if (user.role === 'teacher') return threads.filter((t) => t.unreadForTeacher).length;
    return threads.filter((t) => t.status === 'pending').length;
  }

  // ---- Notes & PYQ Vault (Cloud Firestore) ----
  addNote(noteData) {
    const id = uid('note');
    const note = {
      id,
      downloads: 0,
      createdAt: new Date().toISOString(),
      ...noteData,
    };
    this.state.notes.unshift(note);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'notes', id), note).catch((e) => console.error('addNote failed:', e));
    const author = this.getUser(note.uploadedBy);
    this.logActivity(`${author?.name || 'Staff'} uploaded ${note.type}: "${note.title}"`, 'vault');
    return note;
  }

  updateNote(id, patch) {
    const idx = this.state.notes.findIndex((n) => n.id === id);
    if (idx >= 0) this.state.notes[idx] = { ...this.state.notes[idx], ...patch };
    this.emit();
    if (this._canWriteCloud()) updateDoc(doc(db, 'notes', id), patch).catch((e) => console.error('updateNote failed:', e));
    return this.state.notes[idx] || null;
  }

  deleteNote(id) {
    const target = this.state.notes.find((n) => n.id === id);
    this.state.notes = this.state.notes.filter((n) => n.id !== id);
    this.emit();
    if (this._canWriteCloud()) deleteDoc(doc(db, 'notes', id)).catch((e) => console.error('deleteNote failed:', e));
    if (target) this.logActivity(`Deleted resource "${target.title}"`, 'vault');
  }

  incrementDownload(id) {
    const n = this.state.notes.find((x) => x.id === id);
    if (n) {
      n.downloads = (n.downloads || 0) + 1;
      this.emit();
    }
    if (this._canWriteCloud()) updateDoc(doc(db, 'notes', id), { downloads: increment(1) }).catch((e) => console.warn('incrementDownload:', e.message));
  }

  // ---- Live Notice Board (Cloud Firestore) ----
  addNotice(data) {
    const id = uid('not');
    const notice = {
      id,
      createdAt: new Date().toISOString(),
      readBy: [data.postedBy],
      ...data,
    };
    this.state.notices.unshift(notice);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'notices', id), notice).catch((e) => console.error('addNotice failed:', e));
    const author = this.getUser(data.postedBy);
    this.logActivity(`${author?.name || 'Admin'} posted ${data.priority} notice: "${data.title}"`, 'notice');
    return notice;
  }

  updateNotice(id, patch) {
    const idx = this.state.notices.findIndex((n) => n.id === id);
    if (idx >= 0) this.state.notices[idx] = { ...this.state.notices[idx], ...patch };
    this.emit();
    if (this._canWriteCloud()) updateDoc(doc(db, 'notices', id), patch).catch((e) => console.error('updateNotice failed:', e));
    return this.state.notices[idx] || null;
  }

  deleteNotice(id) {
    this.state.notices = this.state.notices.filter((n) => n.id !== id);
    this.emit();
    if (this._canWriteCloud()) deleteDoc(doc(db, 'notices', id)).catch((e) => console.error('deleteNotice failed:', e));
  }

  markNoticeRead(noticeId, userId) {
    const n = this.state.notices.find((x) => x.id === noticeId);
    if (n && !(n.readBy || []).includes(userId)) {
      n.readBy = [...(n.readBy || []), userId];
      this.emit();
    }
    if (this._canWriteCloud()) updateDoc(doc(db, 'notices', noticeId), { readBy: arrayUnion(userId) }).catch((e) => console.warn('markNoticeRead:', e.message));
  }

  markAllNoticesRead(user) {
    this.getVisibleNotices(user).forEach((n) => {
      if (!(n.readBy || []).includes(user.id)) this.markNoticeRead(n.id, user.id);
    });
  }

  // ---- Ask Sir Inbox (Cloud Firestore real-time) ----
  createThread({ studentId, teacherId, subject, topic, text }) {
    const id = uid('thr');
    const student = this.getUser(studentId);
    const thread = {
      id,
      studentId,
      teacherId,
      batchId: student?.batchId || '',
      subject: subject || 'General',
      topic: topic || 'Question from student',
      status: 'pending',
      unreadForStudent: false,
      unreadForTeacher: true,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: uid('msg'),
          senderId: studentId,
          senderRole: 'student',
          text,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    this.state.threads.unshift(thread);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'threads', id), thread).catch((e) => console.error('createThread failed:', e));
    const teacher = this.getUser(teacherId);
    this.logActivity(`${student?.name || 'Student'} asked ${teacher?.name || 'Teacher'}: "${topic}"`, 'message');
    return thread;
  }

  replyThread(threadId, senderUser, text) {
    const t = this.state.threads.find((x) => x.id === threadId);
    if (!t) return null;
    const msg = {
      id: uid('msg'),
      senderId: senderUser.id,
      senderRole: senderUser.role,
      text,
      createdAt: new Date().toISOString(),
    };
    const patch = {
      updatedAt: msg.createdAt,
      status: senderUser.role === 'student' ? 'pending' : 'replied',
      unreadForTeacher: senderUser.role === 'student',
      unreadForStudent: senderUser.role !== 'student',
    };
    t.messages = [...(t.messages || []), msg];
    Object.assign(t, patch);
    this.emit();

    if (this._canWriteCloud()) {
      updateDoc(doc(db, 'threads', threadId), {
        ...patch,
        messages: arrayUnion(msg),
      }).catch((e) => console.error('replyThread failed:', e));
    }
    return t;
  }

  markThreadRead(threadId, user) {
    const t = this.state.threads.find((x) => x.id === threadId);
    if (!t) return;
    const patch = {};
    if (user.role === 'student' && t.unreadForStudent) { t.unreadForStudent = false; patch.unreadForStudent = false; }
    if ((user.role === 'teacher' || user.role === 'admin') && t.unreadForTeacher) { t.unreadForTeacher = false; patch.unreadForTeacher = false; }
    if (Object.keys(patch).length) {
      this.emit();
      if (this._canWriteCloud()) updateDoc(doc(db, 'threads', threadId), patch).catch((e) => console.warn('markThreadRead:', e.message));
    }
  }

  toggleThreadResolved(threadId) {
    const t = this.state.threads.find((x) => x.id === threadId);
    if (!t) return;
    const next = t.status === 'resolved' ? 'replied' : 'resolved';
    t.status = next;
    this.emit();
    if (this._canWriteCloud()) updateDoc(doc(db, 'threads', threadId), { status: next }).catch((e) => console.warn('toggleThreadResolved:', e.message));
  }

  // ---- AI Doubt Solver Chats (Firestore per-user subcollection) ----
  getAiChats(userId) {
    return this.state.aiChats[userId] || [];
  }

  saveAiChat(userId, chat) {
    if (!this.state.aiChats[userId]) this.state.aiChats[userId] = [];
    const idx = this.state.aiChats[userId].findIndex((c) => c.id === chat.id);
    if (idx >= 0) this.state.aiChats[userId][idx] = chat;
    else this.state.aiChats[userId].unshift(chat);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'users', userId, 'aiChats', chat.id), chat).catch((e) => console.warn('saveAiChat:', e.message));
  }

  deleteAiChat(userId, chatId) {
    if (!this.state.aiChats[userId]) return;
    this.state.aiChats[userId] = this.state.aiChats[userId].filter((c) => c.id !== chatId);
    this.emit();
    if (this._canWriteCloud()) deleteDoc(doc(db, 'users', userId, 'aiChats', chatId)).catch((e) => console.warn('deleteAiChat:', e.message));
  }

  // ---- Admin Management (Cloud Firestore) ----
  addBatch(data) {
    const code = (data.code || generateAccessCode(data.name)).toUpperCase().trim();
    if (this.state.batches.some((b) => String(b.code || '').toUpperCase() === code)) {
      return { ok: false, error: 'A batch with this access code already exists.' };
    }
    const id = uid('batch');
    const batch = {
      id,
      name: data.name.trim(),
      code,
      stream: data.stream || 'General',
      classLevel: data.classLevel || 'Class 12',
      schedule: data.schedule || 'Mon–Sat',
      room: data.room || 'Hall A',
      subjects: data.subjects?.length ? data.subjects : ['Physics', 'Chemistry', 'Mathematics'],
      active: data.active !== false,
      createdAt: new Date().toISOString(),
    };
    this.state.batches.push(batch);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'batches', id), batch).catch((e) => console.error('addBatch failed:', e));
    this.logActivity(`Created new batch "${batch.name}" (${batch.code})`, 'batch');
    return { ok: true, batch };
  }

  updateBatch(id, patch) {
    const idx = this.state.batches.findIndex((b) => b.id === id);
    if (idx === -1) return { ok: false, error: 'Batch not found.' };
    if (patch.code) {
      const code = patch.code.toUpperCase().trim();
      if (this.state.batches.some((b) => b.id !== id && String(b.code || '').toUpperCase() === code)) {
        return { ok: false, error: 'Another batch already uses that Access Code.' };
      }
      patch.code = code;
    }
    this.state.batches[idx] = { ...this.state.batches[idx], ...patch };
    this.emit();
    if (this._canWriteCloud()) updateDoc(doc(db, 'batches', id), patch).catch((e) => console.error('updateBatch failed:', e));
    this.logActivity(`Updated batch "${this.state.batches[idx].name}"`, 'batch');
    return { ok: true, batch: this.state.batches[idx] };
  }

  deleteBatch(id) {
    const b = this.getBatch(id);
    this.state.batches = this.state.batches.filter((x) => x.id !== id);
    this.emit();
    if (this._canWriteCloud()) deleteDoc(doc(db, 'batches', id)).catch((e) => console.error('deleteBatch failed:', e));
    if (b) this.logActivity(`Deleted batch "${b.name}"`, 'batch');
  }

  addUserAdmin(data) {
    const normEmail = String(data.email || '').trim().toLowerCase();
    if (!normEmail || this.state.users.some((u) => String(u.email || '').toLowerCase() === normEmail)) {
      return { ok: false, error: 'Please provide a unique email address.' };
    }
    const id = uid(data.role === 'teacher' ? 'pre_t' : 'pre_s');
    const user = {
      id,
      status: 'active',
      authLinked: false, // Will auto-link to Firebase Auth UID when this person signs in/up
      createdAt: new Date().toISOString(),
      ...data,
      email: normEmail,
    };
    delete user.password; // Passwords are managed exclusively by Firebase Auth
    if (user.role === 'student' && !user.rollNo) {
      const b = this.getBatch(user.batchId);
      const count = this.state.users.filter((u) => u.role === 'student').length + 1;
      user.rollNo = `GH-${b ? b.code.slice(0, 2) : 'ST'}-${String(count).padStart(3, '0')}`;
    }
    this.state.users.push(user);
    this.emit();
    if (this._canWriteCloud()) setDoc(doc(db, 'users', id), user).catch((e) => console.error('addUserAdmin failed:', e));
    this.logActivity(`Pre-registered ${user.role}: ${user.name}`, 'user');
    return { ok: true, user };
  }

  updateUser(id, patch) {
    const idx = this.state.users.findIndex((u) => u.id === id);
    if (idx === -1) return { ok: false, error: 'User not found.' };
    const cleanPatch = { ...patch };
    delete cleanPatch.password;
    if (cleanPatch.email) {
      const norm = cleanPatch.email.trim().toLowerCase();
      if (this.state.users.some((u) => u.id !== id && String(u.email || '').toLowerCase() === norm)) {
        return { ok: false, error: 'Email already used by another account.' };
      }
      cleanPatch.email = norm;
    }
    this.state.users[idx] = { ...this.state.users[idx], ...cleanPatch };
    this.emit();
    if (this._canWriteCloud()) updateDoc(doc(db, 'users', id), cleanPatch).catch((e) => console.error('updateUser failed:', e));
    return { ok: true, user: this.state.users[idx] };
  }

  deleteUser(id) {
    const u = this.getUser(id);
    if (!u || u.id === this.state.session.currentUserId) return;
    this.state.users = this.state.users.filter((x) => x.id !== id);
    this.emit();
    if (this._canWriteCloud()) deleteDoc(doc(db, 'users', id)).catch((e) => console.error('deleteUser failed:', e));
    this.logActivity(`Removed ${u.role} profile: ${u.name}`, 'user');
  }

  updateSettings(patch) {
    this.state.settings = { ...this.state.settings, ...patch };
    this.emit();
    if (this._canWriteCloud()) {
      setDoc(doc(db, 'settings', 'institute'), this.state.settings, { merge: true }).catch((e) =>
        console.error('updateSettings failed:', e)
      );
    }
    this.logActivity('Updated institute app-wide settings', 'settings');
  }

  // Non-destructive starter data seeder for a fresh Firestore project
  async seedSampleData(creatorUid) {
    if (!this.configured) return { ok: false, error: 'Firebase not configured yet.' };
    try {
      const seed = createStarterCatalog(creatorUid || this.state.session.currentUserId || 'admin');
      const wb = writeBatch(db);
      wb.set(doc(db, 'settings', 'institute'), seed.settings, { merge: true });
      seed.batches.forEach((b) => wb.set(doc(db, 'batches', b.id), b, { merge: true }));
      seed.notes.forEach((n) => wb.set(doc(db, 'notes', n.id), n, { merge: true }));
      seed.notices.forEach((n) => wb.set(doc(db, 'notices', n.id), n, { merge: true }));
      await wb.commit();
      this.logActivity('Seeded starter batches, notes, PYQs & notices to Firestore', 'settings');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: friendlyAuthError(err) };
    }
  }
}

export const store = new GurukulStore();
