import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import type { accountClient } from '../../lib/firebaseClient';
import { emptyNotes, type Notes, useNotes } from '../../lib/storage';

export const accountConfigured = Boolean(import.meta.env.VITE_FIREBASE_CONFIG);
type Client = typeof accountClient;

export function useAccount() {
  const [session, setSession] = useState<{ client?: Client; user: User | null; ready: boolean; failed: boolean }>({
    user: null, ready: !accountConfigured, failed: false,
  });

  useEffect(() => {
    if (!accountConfigured) return;
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    const fail = () => { if (!disposed) setSession({ user: null, ready: true, failed: true }); };
    import('../../lib/firebaseClient').then(({ accountClient: client }) => {
      if (disposed) return;
      unsubscribe = client.observe(user => {
        if (!disposed) setSession({ client, user, ready: true, failed: false });
      }, fail);
    }).catch(fail);
    return () => { disposed = true; unsubscribe?.(); };
  }, []);

  return session;
}

export function mergeNotes(remote: Notes, guest: Notes): Notes {
  function merge<T>(saved: T[], incoming: T[], key: (item: T) => string) {
    const existing = new Set(saved.map(key));
    return [...saved, ...incoming.filter(item => !existing.has(key(item)))];
  }
  return {
    favorites: merge(remote.favorites, guest.favorites, item => item.recipeId),
    pantry: merge(remote.pantry, guest.pantry, item => item.ingredientId),
    shoppingList: merge(remote.shoppingList, guest.shoppingList, item => item.id),
  };
}

export function useAccountNotes(account: ReturnType<typeof useAccount>) {
  const guest = useNotes();
  const uid = account.user?.uid;
  const [remote, setRemote] = useState<{ uid: string; notes: Notes; loaded: boolean; warning: string }>();
  const [attempt, setAttempt] = useState(0);
  const uidRef = useRef(uid);
  uidRef.current = uid;
  const cloud = remote?.uid === uid ? remote : undefined;

  useEffect(() => {
    if (!uid || !account.client) return;
    return account.client.watchNotes(uid, notes => setRemote({ uid, notes, loaded: true, warning: '' }),
      () => setRemote({ uid, notes: emptyNotes, loaded: false, warning: 'Catatan akun belum bisa dimuat.' }));
  }, [uid, account.client, attempt]);

  async function change(update: (notes: Notes) => Notes, replace = false) {
    if (!uid) {
      guest.change(update, replace);
      return true;
    }
    if (!account.client || !cloud?.loaded) {
      setRemote({ uid, notes: emptyNotes, loaded: false, warning: 'Tunggu catatan akun selesai dimuat.' });
      return false;
    }
    try {
      await account.client.updateNotes(uid, update);
      return true;
    } catch {
      if (uidRef.current === uid) {
        setRemote(current => current?.uid === uid ? {
          ...current, warning: 'Perubahan belum tersimpan ke akun. Periksa koneksi dan coba lagi.',
        } : current);
      }
      return false;
    }
  }

  return {
    notes: uid ? cloud?.notes ?? emptyNotes : guest.notes,
    warning: uid ? cloud?.warning ?? '' : guest.warning,
    loaded: Boolean(cloud?.loaded),
    retry: () => setAttempt(current => current + 1),
    hasGuestNotes: Boolean(guest.notes.favorites.length || guest.notes.pantry.length || guest.notes.shoppingList.length),
    copyGuestNotes: () => change(notes => mergeNotes(notes, guest.notes)),
    change,
  };
}
