import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  getFirebaseAuth,
  getFirebaseRtdb,
  onAuthStateChanged,
  rtdbGet,
  rtdbRef,
  rtdbSet,
  rtdbUpdate,
  signOut,
  type FirebaseUser,
} from '../lib/firebase';
import { clearUserLocalData } from '../db/local';
import { stopPull } from '../sync/engine';

export interface Profile {
  id: string;
  username: string;
  discriminator?: string | null;
  display_name: string;
  avatar_url: string | null;
  role: 'user' | 'admin';
  approved: boolean;
}

interface AuthState {
  loading: boolean;
  session: FirebaseUser | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);
export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fuera de <AuthProvider>');
  return v;
};

export function authMessage(error: { code?: string; message?: string } | null): string | null {
  if (!error) return null;
  const code = (error.code ?? '').toLowerCase();
  const msg = (error.message ?? '').toLowerCase();
  if (code.includes('auth/wrong-password') || code.includes('auth/invalid-credential') || msg.includes('invalid login')) {
    return 'Usuario/correo o contraseña incorrectos.';
  }
  if (code.includes('auth/email-already-in-use') || msg.includes('already registered')) {
    return 'Esa cuenta ya existe. Inicia sesión.';
  }
  if (code.includes('auth/weak-password') || msg.includes('password should be')) {
    return 'La contraseña es demasiado corta: usa al menos 6 caracteres.';
  }
  if (code.includes('auth/user-not-found')) return 'No existe una cuenta con ese usuario o correo.';
  if (code.includes('auth/too-many-requests') || msg.includes('rate limit')) return 'Demasiados intentos. Espera unos minutos.';
  if (code.includes('auth/network-request-failed') || msg.includes('network')) {
    return 'No hay conexión. Inténtalo de nuevo cuando vuelva.';
  }
  return 'No se pudo completar la operación. Inténtalo de nuevo.';
}

function fallbackProfile(user: FirebaseUser): Profile {
  const base = user.email?.split('@')[0] || user.displayName || user.uid.slice(0, 8);
  return {
    id: user.uid,
    username: base,
    discriminator: null,
    display_name: user.displayName || base,
    avatar_url: user.photoURL ?? null,
    role: 'user',
    approved: true,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastUidRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (user: FirebaseUser | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const rtdb = getFirebaseRtdb();
      const snap = await rtdbGet(rtdbRef(rtdb, `users/${user.uid}`));
      if (snap.exists()) {
        const data = snap.val() as Record<string, unknown>;
        const username = String(data.usuario ?? data.username ?? user.email?.split('@')[0] ?? user.uid.slice(0, 8));
        const displayName = String(data.display_name ?? data.usuario ?? username);
        setProfile({
          id: user.uid,
          username,
          discriminator: typeof data.discriminator === 'string' ? data.discriminator : null,
          display_name: displayName,
          avatar_url: typeof data.avatar_url === 'string' ? data.avatar_url : null,
          role: data.role === 'admin' ? 'admin' : 'user',
          approved: true,
        });
      } else {
        setProfile(fallbackProfile(user));
      }
    } catch {
      setProfile(fallbackProfile(user));
    }
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      const prevUid = lastUidRef.current;
      const nextUid = user?.uid ?? null;
      if (prevUid !== null && prevUid !== nextUid) {
        stopPull();
        await clearUserLocalData().catch(() => undefined);
      }
      lastUidRef.current = nextUid;
      setSession(user);
      if (user) {
        await loadProfile(user);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [loadProfile]);

  const value = useMemo<AuthState>(() => ({
    loading,
    session,
    profile,
    refreshProfile: () => loadProfile(session),
    signOut: async () => {
      stopPull();
      await signOut(getFirebaseAuth());
      await clearUserLocalData().catch(() => undefined);
      setProfile(null);
    },
  }), [loading, session, profile, loadProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Crea el nodo `/users/{uid}` y el índice `/usernames/{lower}` compatible con PokeLocke. */
export async function createUserProfile(uid: string, usernameOrEmail: string, displayName?: string) {
  const rtdb = getFirebaseRtdb();
  const base = usernameOrEmail.includes('@') ? usernameOrEmail.split('@')[0] : usernameOrEmail.trim();
  const usuario = base || uid.slice(0, 8);
  const discriminator = String(Math.floor(1000 + Math.random() * 9000));
  const now = new Date().toISOString();

  await rtdbUpdate(rtdbRef(rtdb, `users/${uid}`), {
    usuario,
    discriminator,
    display_name: displayName?.trim() || usuario,
    avatar_url: null,
    role: 'user',
    updated_at: now,
  });
  await rtdbSet(rtdbRef(rtdb, `usernames/${usuario.toLowerCase()}`), uid).catch(() => undefined);
}

export async function approveUser(uid: string) {
  const rtdb = getFirebaseRtdb();
  await rtdbUpdate(rtdbRef(rtdb, `users/${uid}`), {
    approved: true,
    updated_at: new Date().toISOString(),
  });
}
