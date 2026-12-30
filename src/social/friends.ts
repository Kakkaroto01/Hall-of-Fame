import {
  getFirebaseRtdb,
  rtdbGet,
  rtdbRef,
  rtdbRemove,
  rtdbSet,
  rtdbUpdate,
} from '../lib/firebase';
import { pullFriends } from '../sync/engine';

export type Relation = 'friends' | 'sent' | 'received' | 'none';

export function relationOf(friendships: any[], me: string, other: string): { relation: Relation; id?: string } {
  const f = friendships.find(
    (x) => (x.requester_id === me && x.addressee_id === other) || (x.requester_id === other && x.addressee_id === me),
  );
  if (!f) return { relation: 'none' };
  if (f.status === 'accepted') return { relation: 'friends', id: f.id };
  return { relation: f.requester_id === me ? 'sent' : 'received', id: f.id };
}

export interface FoundUser {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

const fail = (message: string) => ({ ok: false, message } as const);

export async function searchUsers(queryText: string, me: string) {
  const q = queryText.trim().toLowerCase().replace(/[^a-z0-9_#]/g, '');
  if (q.length < 3) return fail('Escribe al menos 3 caracteres del nombre de usuario.');
  try {
    const rtdb = getFirebaseRtdb();
    const snap = await rtdbGet(rtdbRef(rtdb, 'users'));
    if (!snap.exists()) return { ok: true, data: [] as FoundUser[] };
    const raw = snap.val() as Record<string, Record<string, unknown>>;
    const all: FoundUser[] = [];
    for (const [uid, data] of Object.entries(raw)) {
      if (!data || uid === me) continue;
      const username = String(data.usuario ?? data.username ?? '');
      const displayName = String(data.display_name ?? username);
      const disc = typeof data.discriminator === 'string' ? data.discriminator : '';
      const fullTag = disc ? `${username}#${disc}`.toLowerCase() : username.toLowerCase();
      if (
        username.toLowerCase().includes(q) ||
        displayName.toLowerCase().includes(q) ||
        fullTag.includes(q)
      ) {
        all.push({
          id: uid,
          username: disc ? `${username}#${disc}` : username,
          display_name: displayName || username,
          avatar_url: typeof data.avatar_url === 'string' ? data.avatar_url : null,
        });
      }
    }
    return { ok: true, data: all.slice(0, 10) };
  } catch {
    return fail('No se pudo buscar. Inténtalo de nuevo.');
  }
}

async function act(run: () => Promise<void>, dupMessage?: string) {
  try {
    await run();
    await pullFriends().catch(() => undefined);
    return { ok: true, data: undefined } as const;
  } catch {
    return fail(dupMessage ?? 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
}

export const sendRequest = (me: string, other: string) =>
  act(async () => {
    const rtdb = getFirebaseRtdb();
    const id = [me, other].sort().join('_');
    const ref = rtdbRef(rtdb, `hof/friendships/${id}`);
    const existing = await rtdbGet(ref);
    if (existing.exists()) {
      throw new Error('Friendship already exists');
    }
    await rtdbSet(ref, {
      id,
      requester_id: me,
      addressee_id: other,
      status: 'pending',
      created_at: new Date().toISOString(),
    });
  }, 'Ya existe una solicitud o una amistad con esa persona.');

export const acceptRequest = (id: string) =>
  act(async () => {
    const rtdb = getFirebaseRtdb();
    await rtdbUpdate(rtdbRef(rtdb, `hof/friendships/${id}`), {
      status: 'accepted',
      responded_at: new Date().toISOString(),
    });
  });

export const removeFriendship = (id: string) => {
  if (id.startsWith('pokelocke:')) {
    return Promise.resolve(fail('Las amistades de PokeLocke se gestionan desde la app PokeLocke.'));
  }
  return act(async () => {
    const rtdb = getFirebaseRtdb();
    await rtdbRemove(rtdbRef(rtdb, `hof/friendships/${id}`));
  });
};
