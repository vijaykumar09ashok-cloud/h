// ============================================================================
// Firebase Configuration & SDK Initialization (Zero-Build ESM via gstatic CDN)
// Project ID: gurukul-hub-20414
// ============================================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  arrayUnion,
  increment,
  writeBatch,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-storage.js';

// Firebase Web App config (Project: gurukul-hub-20414)
export const firebaseConfig = {
  apiKey: "AIzaSyAIGJNZEPO5QW3_fkdPUopt-NMXvpEYmYU",
  authDomain: "gurukul-hub-20414.firebaseapp.com",
  projectId: "gurukul-hub-20414",
  storageBucket: "gurukul-hub-20414.firebasestorage.app",
  messagingSenderId: "628309802761",
  appId: "1:628309802761:web:805b9e6642e458776c5dd8",
  measurementId: "G-ERV6ZXJ64K",
};

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig &&
      firebaseConfig.apiKey &&
      !String(firebaseConfig.apiKey).startsWith("PASTE_") &&
      firebaseConfig.appId &&
      !String(firebaseConfig.appId).startsWith("PASTE_") &&
      firebaseConfig.projectId
  );
}

let app = null;
let auth = null;
let db = null;
let storage = null;
let googleProvider = null;

if (isFirebaseConfigured()) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  try {
    storage = getStorage(app);
  } catch (e) {
    console.warn('Optional Firebase Storage init skipped:', e.message);
  }
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

// Optional helper: upload a Vault PDF/image to Firebase Storage (requires Storage enabled in Firebase Console)
export async function uploadVaultFile(file, batchId = 'general') {
  if (!storage || !file) return null;
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const fileRef = storageRef(storage, `vault/${batchId}/${safeName}`);
  const snap = await uploadBytes(fileRef, file);
  return getDownloadURL(snap.ref);
}

export {
  app,
  auth,
  db,
  storage,
  googleProvider,
  // Auth helpers
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  signOut,
  // Firestore helpers
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  arrayUnion,
  increment,
  writeBatch,
  serverTimestamp,
};
