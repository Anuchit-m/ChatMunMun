import { doc, setDoc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';

export const setUserOnline = async (userId) => {
  await setDoc(doc(db, 'presence', userId), {
    isOnline: true,
    lastSeen: serverTimestamp(),
    isTyping: false,
  }, { merge: true });
};

export const setUserOffline = async (userId) => {
  await setDoc(doc(db, 'presence', userId), {
    isOnline: false,
    lastSeen: serverTimestamp(),
    isTyping: false,
  }, { merge: true });
};

export const setTyping = async (userId, isTyping) => {
  await updateDoc(doc(db, 'presence', userId), { isTyping });
};

export const listenToPresence = (userId, callback) => {
  return onSnapshot(doc(db, 'presence', userId), (snap) => {
    if (snap.exists()) {
      callback(snap.data());
    } else {
      callback({ isOnline: false, isTyping: false });
    }
  });
};

export const formatLastSeen = (lastSeen) => {
  if (!lastSeen) return '';
  const diff = Math.floor((Date.now() - lastSeen.toDate()) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
};
