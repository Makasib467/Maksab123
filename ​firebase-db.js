import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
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

function normalizeUserId(userId) {
  const clean = String(userId ?? "").trim();
  if (!clean || clean === "undefined" || clean === "null") {
    throw new Error("معرّف المستخدم (userId) غير صالح");
  }
  return clean;
}

export async function getOrCreateUser(userId, defaults = {}) {
  const safeId = normalizeUserId(userId);
  const ref = doc(db, USERS_COLLECTION, safeId);
  const snap = await getDoc(ref);

  const cleanDefaults = Object.fromEntries(
    Object.entries(defaults).filter(([, v]) => v !== undefined && v !== "")
  );

  if (!snap.exists()) {
    const initialData = {
      uid: safeId,
      name: "",
      phone: "",
      balance: 0,
      balanceUsd: 0,
      vip: "VIP 1",
      status: "active",
      completedTasks: [],
      transactions: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      ...cleanDefaults
    };
    await setDoc(ref, initialData);
    const createdSnap = await getDoc(ref);
    return { id: ref.id, ...(createdSnap.exists() ? createdSnap.data() : initialData) };
  }

  // إذا وُجد المستند وأرسل المستخدم بيانات هوية جديدة، ندمجها بأمان
  if (Object.keys(cleanDefaults).length > 0) {
    await setDoc(ref, { ...cleanDefaults, updatedAt: serverTimestamp() }, { merge: true });
  }

  const latestSnap = await getDoc(ref);
  return { id: ref.id, ...latestSnap.data() };
}

export function watchUser(userId, callback, onError) {
  const safeId = normalizeUserId(userId);
  const ref = doc(db, USERS_COLLECTION, safeId);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) callback({ id: ref.id, ...snap.data() });
    },
    (err) => {
      console.error("watchUser error:", err);
      if (onError) onError(err);
    }
  );
}

export async function updateUserProfile(userId, data) {
  const safeId = normalizeUserId(userId);
  const ref = doc(db, USERS_COLLECTION, safeId);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}
