import {
  cleanForRtdb,
  getFirebaseAuth,
  getFirebaseRtdb,
  rtdbGet,
  rtdbOnValue,
  rtdbRef,
  rtdbRemove,
  rtdbSet,
  rtdbUpdate,
  type DataSnapshot,
  type Unsubscribe,
} from '../lib/firebase';
import { pullCatalogIfStale, pullFormsIfStale } from '../catalog/remote';
import {
  db as localDb,
  SYNC_TABLES,
  type EntryVersionRow,
  type FriendshipRow,
  type LocalRow,
  type OutboxOp,
  type ProfileRow,
  type StageSnapshotRow,
  type TeamMemberRow,
} from '../db/local';

let activeUnsubs: Unsubscribe[] = [];

export function stopPull(): void {
  for (const unsub of activeUnsubs) unsub();
  activeUnsubs = [];
}

/** Envía la cola local a Firebase Realtime Database (`/hof/{tabla}/{uid}/{rowId}`). */
export async function push(): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return;

  const ops = await localDb.outbox
    .filter((o) => o.status === 'pending' || (o.status === 'error' && (o.attempts ?? 0) < 5))
    .sortBy('id');

  for (const op of ops) {
    try {
      if (op.table === 'league_team_member') {
        await pushMember(op, user.uid);
      } else if (op.kind === 'insert') {
        await pushInsert(op, user.uid);
      } else {
        await pushUpdate(op, user.uid);
      }
    } catch (e: unknown) {
      await localDb.outbox.update(op.id!, {
        status: 'error',
        attempts: (op.attempts ?? 0) + 1,
        error: String((e as { message?: string })?.message ?? e),
      });
    }
  }
}

async function pushMember(op: OutboxOp, uid: string) {
  const { locke_id, entry_id } = op.patch as { locke_id: string; entry_id: string };
  const rtdb = getFirebaseRtdb();
  const node = rtdbRef(rtdb, `hof/league_team_member/${uid}/${locke_id}_${entry_id}`);
  if (op.kind === 'insert') {
    await rtdbSet(
      node,
      cleanForRtdb({ locke_id, entry_id, owner_id: uid, created_at: new Date().toISOString() }),
    );
  } else {
    await rtdbRemove(node);
  }
  await localDb.outbox.delete(op.id!);
}

async function pushInsert(op: OutboxOp, uid: string) {
  const rtdb = getFirebaseRtdb();
  const node = rtdbRef(rtdb, `hof/${op.table}/${uid}/${op.rowId}`);
  const now = new Date().toISOString();
  await rtdbSet(
    node,
    cleanForRtdb({
      id: op.rowId,
      version: op.baseVersion || 1,
      ...op.patch,
      owner_id: uid,
      created_at: (op.patch.created_at as string | undefined) ?? now,
      updated_at: now,
    }),
  );
  await localDb.outbox.delete(op.id!);
}

async function pushUpdate(op: OutboxOp, uid: string) {
  const rtdb = getFirebaseRtdb();
  const node = rtdbRef(rtdb, `hof/${op.table}/${uid}/${op.rowId}`);
  const localRow = op.table === 'league_team_member' ? undefined : await localDb.rows(op.table).get(op.rowId);
  const needsFullSeed = op.table === 'locke' || localRow?.source === 'pokelocke';
  const payload = needsFullSeed && localRow
    ? {
        ...localRow,
        ...op.patch,
        id: op.rowId,
        owner_id: uid,
        updated_at: new Date().toISOString(),
      }
    : {
        ...op.patch,
        owner_id: uid,
        updated_at: new Date().toISOString(),
      };
  await rtdbUpdate(node, cleanForRtdb(payload));
  await localDb.outbox.delete(op.id!);
}

/**
 * Importa lockes creados en la app móvil / launcher (`/user_lockes/{uid}` y `/lockes/{lockeId}`)
 * hacia Dexie si aún no existen localmente, sin pisar extensiones de Hall of Fame.
 */
async function syncPokeLockeRuns(uid: string): Promise<void> {
  const rtdb = getFirebaseRtdb();
  const idxSnap = await rtdbGet(rtdbRef(rtdb, `user_lockes/${uid}`)).catch(() => null);
  if (!idxSnap || !idxSnap.exists()) return;
  const map = idxSnap.val() as Record<string, Record<string, unknown>>;
  const ids = Object.keys(map ?? {});
  for (const lockeId of ids) {
    const existing = await localDb.locke.get(lockeId);
    if (existing) {
      if (!existing.game_version_id && !existing.pokelocke_game) {
        const gameSnap = await rtdbGet(rtdbRef(rtdb, `lockes/${lockeId}/juego`)).catch(() => null);
        const gameStr = gameSnap?.exists() ? gameSnap.val() : map[lockeId]?.juego;
        if (typeof gameStr === 'string' && gameStr.trim()) {
          await localDb.locke.update(lockeId, { pokelocke_game: gameStr.trim() });
        }
      }
      continue;
    }
    const summary = map[lockeId] ?? {};
    const fullSnap = await rtdbGet(rtdbRef(rtdb, `lockes/${lockeId}`)).catch(() => null);
    const full = (fullSnap?.exists() ? fullSnap.val() : summary) as Record<string, unknown>;
    const lastActive = typeof full.lastActive === 'number' ? new Date(full.lastActive).toISOString() : new Date().toISOString();
    await localDb.locke.put({
      id: lockeId,
      version: 1,
      owner_id: uid,
      title: String(full.nombre ?? summary.nombre ?? 'Aventura PokeLocke'),
      game_version_id: null,
      pokelocke_game: typeof full.juego === 'string' ? full.juego : null,
      started_on: lastActive.slice(0, 10),
      status: 'in_progress',
      result: null,
      visibility: 'friends',
      source: 'pokelocke',
      updated_at: lastActive,
    });
  }
}

/** Escucha en tiempo real `/hof/{tabla}/{uid}` en RTDB y sincroniza con Dexie. */
export async function pull(): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return;

  stopPull();
  const rtdb = getFirebaseRtdb();

  for (const table of SYNC_TABLES) {
    const node = rtdbRef(rtdb, `hof/${table}/${user.uid}`);
    const unsub = rtdbOnValue(node, (snap: DataSnapshot) => {
      const val = (snap.exists() ? snap.val() : {}) as Record<string, Record<string, unknown>>;
      const rows: LocalRow[] = Object.entries(val ?? {}).map(([id, data]) => ({
        id,
        version: typeof data.version === 'number' ? data.version : 1,
        ...data,
        owner_id: (data.owner_id as string | undefined) ?? user.uid,
        updated_at: (data.updated_at as string | undefined) ?? new Date().toISOString(),
      }));
      void localDb.transaction('rw', localDb.rows(table), localDb.outbox, async () => {
        const pendingOps = await localDb.outbox.where('table').equals(table).toArray();
        const pendingIds = new Set(pendingOps.map((o) => o.rowId));
        const safeRows = rows.filter((r) => !pendingIds.has(r.id));
        const remoteIds = new Set(rows.map((r) => r.id));
        const locals = await localDb.rows(table).toArray();
        const toRemove = locals
          .filter((l) => l.owner_id === user.uid && l.source !== 'pokelocke' && !remoteIds.has(l.id) && !pendingIds.has(l.id))
          .map((l) => l.id);
        if (toRemove.length > 0) await localDb.rows(table).bulkDelete(toRemove);
        if (safeRows.length > 0) await localDb.rows(table).bulkPut(safeRows);
      });
    });
    activeUnsubs.push(unsub);
  }

  // Equipo de la Liga
  const teamUnsub = rtdbOnValue(rtdbRef(rtdb, `hof/league_team_member/${user.uid}`), (snap: DataSnapshot) => {
    const val = (snap.exists() ? snap.val() : {}) as Record<string, TeamMemberRow>;
    const rows = Object.values(val ?? {}).filter((m) => m && m.locke_id && m.entry_id);
    void localDb.transaction('rw', localDb.league_team_member, localDb.outbox, async () => {
      const pendingOps = await localDb.outbox.where('table').equals('league_team_member').toArray();
      const pendingKeys = new Set(pendingOps.map((o) => o.rowId));
      const safeRows = rows.filter((m) => !pendingKeys.has(`${m.locke_id}:${m.entry_id}`));
      const remoteKeys = new Set(rows.map((m) => `${m.locke_id}:${m.entry_id}`));
      const locals = await localDb.league_team_member.toArray();
      const toRemove = locals
        .filter((m) => (!m.owner_id || m.owner_id === user.uid) && !remoteKeys.has(`${m.locke_id}:${m.entry_id}`) && !pendingKeys.has(`${m.locke_id}:${m.entry_id}`))
        .map((m) => [m.locke_id, m.entry_id] as [string, string]);
      if (toRemove.length > 0) await localDb.league_team_member.bulkDelete(toRemove);
      if (safeRows.length > 0) await localDb.league_team_member.bulkPut(safeRows);
    });
  });
  activeUnsubs.push(teamUnsub);

  // Historial de versiones/etapas enviadas por el launcher
  const verUnsub = rtdbOnValue(rtdbRef(rtdb, `hof/entry_version/${user.uid}`), (snap: DataSnapshot) => {
    if (!snap.exists()) return;
    const byEntry = snap.val() as Record<string, Record<string, EntryVersionRow>>;
    const rows: EntryVersionRow[] = [];
    for (const [entryId, seqMap] of Object.entries(byEntry ?? {})) {
      for (const [seqKey, item] of Object.entries(seqMap ?? {})) {
        if (!item) continue;
        rows.push({
          ...item,
          id: item.id ?? `${entryId}:${seqKey}`,
          entry_id: item.entry_id ?? entryId,
          seq: typeof item.seq === 'number' ? item.seq : Number(seqKey) || 1,
        });
      }
    }
    if (rows.length > 0) void localDb.entry_version.bulkPut(rows);
  });
  activeUnsubs.push(verUnsub);

  // Snapshots de equipos por etapa enviados por el launcher
  const stageUnsub = rtdbOnValue(rtdbRef(rtdb, `hof/stage_snapshot/${user.uid}`), (snap: DataSnapshot) => {
    const val = (snap.exists() ? snap.val() : {}) as Record<string, StageSnapshotRow>;
    const rows: StageSnapshotRow[] = Object.entries(val ?? {})
      .filter(([, item]) => Boolean(item && item.locke_id))
      .map(([id, item]) => ({
        ...item,
        id: item.id ?? id,
        owner_id: item.owner_id ?? user.uid,
        entry_ids: Array.isArray(item.entry_ids) ? item.entry_ids : [],
        team: Array.isArray(item.team) ? item.team : undefined,
      }));
    const remoteIds = new Set(rows.map((r) => r.id));
    void localDb.transaction('rw', localDb.stage_snapshot, async () => {
      const locals = await localDb.stage_snapshot.toArray();
      const toRemove = locals
        .filter((s) => (!s.owner_id || s.owner_id === user.uid) && !remoteIds.has(s.id))
        .map((s) => s.id);
      if (toRemove.length > 0) await localDb.stage_snapshot.bulkDelete(toRemove);
      if (rows.length > 0) await localDb.stage_snapshot.bulkPut(rows);
    });
  });
  activeUnsubs.push(stageUnsub);

  await syncPokeLockeRuns(user.uid);
}

/**
 * Descarga amistades desde `/users/{uid}/friends` (formato PokeLocke `usuario#1234` o `usuario_1234`)
 * y `/hof/friendships`, y resuelve los perfiles en `profile_cache`.
 */
export async function pullFriends(): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return;
  const rtdb = getFirebaseRtdb();

  const [meSnap, hofFriendSnap, usersSnap] = await Promise.all([
    rtdbGet(rtdbRef(rtdb, `users/${user.uid}`)).catch(() => null),
    rtdbGet(rtdbRef(rtdb, 'hof/friendships')).catch(() => null),
    rtdbGet(rtdbRef(rtdb, 'users')).catch(() => null),
  ]);

  const allUsers = (usersSnap?.exists() ? usersSnap.val() : {}) as Record<string, Record<string, unknown>>;
  const byTag = new Map<string, string>();
  const profiles: ProfileRow[] = [];

  for (const [uid, u] of Object.entries(allUsers)) {
    if (!u || typeof u !== 'object') continue;
    const username = String(u.usuario ?? u.username ?? uid.slice(0, 8));
    const disc = typeof u.discriminator === 'string' ? u.discriminator : '';
    if (disc) {
      byTag.set(`${username.toLowerCase()}#${disc}`, uid);
      byTag.set(`${username.toLowerCase()}_${disc}`, uid);
    }
    byTag.set(username.toLowerCase(), uid);
    profiles.push({
      id: uid,
      username,
      display_name: String(u.display_name ?? username),
      avatar_url: typeof u.avatar_url === 'string' ? u.avatar_url : null,
    });
  }

  const friendships: FriendshipRow[] = [];
  const seen = new Set<string>();

  // 1. Amistades nativas de PokeLocke (`/users/{uid}/friends`)
  const rawFriends = meSnap?.exists() ? (meSnap.val()?.friends as string[] | undefined) : undefined;
  if (Array.isArray(rawFriends)) {
    for (const tag of rawFriends) {
      const friendUid = byTag.get(String(tag).toLowerCase());
      if (!friendUid || friendUid === user.uid) continue;
      const key = [user.uid, friendUid].sort().join(':');
      if (seen.has(key)) continue;
      seen.add(key);
      friendships.push({
        id: `pokelocke:${key}`,
        requester_id: user.uid,
        addressee_id: friendUid,
        status: 'accepted',
      });
    }
  }

  // 2. Solicitudes/amistades gestionadas desde Hall of Fame (`/hof/friendships`)
  if (hofFriendSnap?.exists()) {
    const map = hofFriendSnap.val() as Record<string, FriendshipRow>;
    for (const [id, f] of Object.entries(map ?? {})) {
      if (!f) continue;
      if (f.requester_id !== user.uid && f.addressee_id !== user.uid) continue;
      const key = [f.requester_id, f.addressee_id].sort().join(':');
      if (seen.has(key)) continue;
      seen.add(key);
      friendships.push({ ...f, id });
    }
  }

  await localDb.friendship.clear();
  if (friendships.length > 0) await localDb.friendship.bulkPut(friendships);
  if (profiles.length > 0) await localDb.profile_cache.bulkPut(profiles);

  // Descargar lockes/fichas/equipos visibles de amigos aceptados
  const friendUids = Array.from(
    new Set(
      friendships
        .filter((f) => f.status === 'accepted')
        .map((f) => (f.requester_id === user.uid ? f.addressee_id : f.requester_id))
        .filter((fid) => fid && fid !== user.uid),
    ),
  );
  if (friendUids.length === 0) return;

  const friendLockes: LocalRow[] = [];
  const friendEntries: LocalRow[] = [];
  const friendMembers: TeamMemberRow[] = [];

  await Promise.all(
    friendUids.map(async (fUid) => {
      const [lSnap, eSnap, mSnap] = await Promise.all([
        rtdbGet(rtdbRef(rtdb, `hof/locke/${fUid}`)).catch(() => null),
        rtdbGet(rtdbRef(rtdb, `hof/pokemon_entry/${fUid}`)).catch(() => null),
        rtdbGet(rtdbRef(rtdb, `hof/league_team_member/${fUid}`)).catch(() => null),
      ]);
      const visibleLockeIds = new Set<string>();
      if (lSnap?.exists()) {
        const lMap = lSnap.val() as Record<string, Record<string, unknown>>;
        for (const [id, data] of Object.entries(lMap ?? {})) {
          if (!data || data.deleted_at || data.visibility === 'private') continue;
          visibleLockeIds.add(id);
          friendLockes.push({
            id,
            version: typeof data.version === 'number' ? data.version : 1,
            ...data,
            owner_id: (data.owner_id as string | undefined) ?? fUid,
          });
        }
      }
      if (eSnap?.exists() && visibleLockeIds.size > 0) {
        const eMap = eSnap.val() as Record<string, Record<string, unknown>>;
        for (const [id, data] of Object.entries(eMap ?? {})) {
          if (!data || data.deleted_at || !visibleLockeIds.has(String(data.locke_id ?? ''))) continue;
          friendEntries.push({
            id,
            version: typeof data.version === 'number' ? data.version : 1,
            ...data,
            owner_id: (data.owner_id as string | undefined) ?? fUid,
          });
        }
      }
      if (mSnap?.exists() && visibleLockeIds.size > 0) {
        const mMap = mSnap.val() as Record<string, TeamMemberRow>;
        for (const m of Object.values(mMap ?? {})) {
          if (!m || !m.locke_id || !m.entry_id || !visibleLockeIds.has(m.locke_id)) continue;
          friendMembers.push({ ...m, owner_id: m.owner_id ?? fUid });
        }
      }
    }),
  );

  if (friendLockes.length > 0) await localDb.locke.bulkPut(friendLockes);
  if (friendEntries.length > 0) await localDb.pokemon_entry.bulkPut(friendEntries);
  if (friendMembers.length > 0) await localDb.league_team_member.bulkPut(friendMembers);
}

/** Sincroniza catálogos + datos al abrir, mantiene listeners en tiempo real y reintenta la cola cada 30 s. */
export function startSync(): () => void {
  let cancelled = false;

  const bootstrap = async () => {
    await Promise.all([
      pullCatalogIfStale().catch(() => undefined),
      pullFormsIfStale().catch(() => undefined),
    ]);
    if (cancelled) return;
    await push();
    if (cancelled) return;
    await pull();
    if (cancelled) return;
    await pullFriends();
  };

  void bootstrap().catch(() => undefined);

  const timer = window.setInterval(() => {
    if (cancelled) return;
    const uid = getFirebaseAuth().currentUser?.uid;
    void push()
      .then(() => (uid ? syncPokeLockeRuns(uid) : undefined))
      .catch(() => undefined);
  }, 30_000);

  return () => {
    cancelled = true;
    window.clearInterval(timer);
    stopPull();
  };
}

/** Resuelve un conflicto sobrescribiendo con la versión elegida por el usuario. */
export async function resolveConflict(rowId: string, merged: Record<string, unknown>) {
  const c = await localDb.conflicts.get(rowId);
  if (!c) return;
  await localDb.outbox.where('rowId').equals(rowId).delete();
  await localDb.outbox.add({
    table: c.table,
    kind: 'update',
    rowId,
    baseVersion: 0,
    patch: merged,
    status: 'pending',
    createdAt: Date.now(),
  });
  await localDb.conflicts.update(rowId, { status: 'resolved', resolution: merged });
}

/** Elimina un snapshot de etapa tanto en Firebase RTDB como en Dexie local. */
export async function deleteStageSnapshot(snapshotId: string): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (user) {
    const rtdb = getFirebaseRtdb();
    await rtdbRemove(rtdbRef(rtdb, `hof/stage_snapshot/${user.uid}/${snapshotId}`));
  }
  await localDb.stage_snapshot.delete(snapshotId);
}

/** Renombra la etiqueta de un snapshot de etapa en Firebase RTDB y Dexie local. */
export async function renameStageSnapshot(snapshotId: string, newLabel: string): Promise<void> {
  const clean = newLabel.trim();
  if (!clean) return;
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (user) {
    const rtdb = getFirebaseRtdb();
    await rtdbUpdate(rtdbRef(rtdb, `hof/stage_snapshot/${user.uid}/${snapshotId}`), {
      label: clean,
    });
  }
  await localDb.stage_snapshot.update(snapshotId, { label: clean });
}
