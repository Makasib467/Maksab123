import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCMnas7bxEJNngxwIPIeQqAf7KzTEDAWh8",
  authDomain: "maksab-eb265.firebaseapp.com",
  projectId: "maksab-eb265",
  storageBucket: "maksab-eb265.firebasestorage.app",
  messagingSenderId: "8707976900",
  appId: "1:8707976900:web:d6173d9561dbdeca8d2391",
  measurementId: "G-YSQ37VR5R4"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const USERS_COLLECTION = "maksaa";

export async function getOrCreateUser(userId, defaults = {}) {
  const ref = doc(db, USERS_COLLECTION, String(userId));
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    const initialData = {
      balance: 0,
      vip: "VIP 1",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...defaults
    };
    await setDoc(ref, initialData);
    return { id: ref.id, ...initialData };
  }
  return { id: ref.id, ...snap.data() };
}

export function watchUser(userId, callback) {
  const ref = doc(db, USERS_COLLECTION, String(userId));
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) callback({ id: ref.id, ...snap.data() });
  });
}

export async function updateUserProfile(userId, data) {
  const ref = doc(db, USERS_COLLECTION, String(userId));
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
}
