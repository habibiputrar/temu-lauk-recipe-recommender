import { getApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getAuth, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User,
} from 'firebase/auth';
import {
  connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction,
  type DocumentData,
} from 'firebase/firestore';
import { emptyNotes, parseBackup, serialize, type Notes } from './storage';

const maxPayloadBytes = 900_000;

function decode(value?: DocumentData): Notes {
  if (!value) return emptyNotes;
  if (value.schemaVersion !== 1 || typeof value.payload !== 'string') {
    throw new Error('Format catatan akun tidak dikenal');
  }
  return parseBackup(value.payload);
}

function loadOptions(): FirebaseOptions {
  const options: FirebaseOptions = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
  if (!options || !options.apiKey || !options.authDomain || !options.projectId || !options.appId) {
    throw new Error('Konfigurasi Firebase belum lengkap');
  }
  return options;
}

const existing = getApps().length > 0;
const app = existing ? getApp() : initializeApp(loadOptions());
const auth = getAuth(app);
const db = getFirestore(app);
if (!existing && import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

function noteRef(uid: string) {
  return doc(db, 'accounts', uid, 'notes', 'current');
}

export const accountClient = {
  observe: (change: (user: User | null) => void, failed: () => void) => onAuthStateChanged(auth, change, failed),
  login: (email: string, password: string) => signInWithEmailAndPassword(auth, email, password),
  register: (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password),
  resetPassword: (email: string) => sendPasswordResetEmail(auth, email),
  logout: () => signOut(auth),
  watchNotes(uid: string, change: (notes: Notes) => void, failed: () => void) {
    return onSnapshot(noteRef(uid), { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache) return;
      try { change(decode(snapshot.data())); } catch { failed(); }
    }, failed);
  },
  async updateNotes(uid: string, update: (notes: Notes) => Notes) {
    await runTransaction(db, async transaction => {
      const ref = noteRef(uid);
      const snapshot = await transaction.get(ref);
      const payload = serialize(update(decode(snapshot.data())));
      parseBackup(payload);
      if (new TextEncoder().encode(payload).length > maxPayloadBytes) {
        throw new Error('Catatan akun melebihi kapasitas penyimpanan');
      }
      transaction.set(ref, { schemaVersion: 1, payload });
    });
  },
};
