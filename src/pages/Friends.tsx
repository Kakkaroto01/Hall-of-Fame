import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import {
  acceptRequest,
  relationOf,
  removeFriendship,
  searchUsers,
  sendRequest,
  type FoundUser,
} from '../social/friends';
import { EmptyState } from '../ui/EmptyState';
import { SearchIcon, UsersIcon } from '../ui/Icons';

function initialsOf(name?: string | null): string {
  const clean = (name ?? '').trim();
  if (!clean) return '?';
  const parts = clean.split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : clean.slice(0, 2).toUpperCase();
}

export function Friends() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const [query, setQuery] = useState('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<FoundUser[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [sending, setSending] = useState<Set<string>>(new Set());

  const data = useLiveQuery(async () => {
    const [friendships, profiles] = await Promise.all([
      db.friendship.toArray(),
      db.profile_cache.toArray(),
    ]);
    return { friendships, profiles };
  }, []);

  const friendships = data?.friendships ?? [];
  const profiles = data?.profiles ?? [];
  const accepted = friendships.filter((f) => f.status === 'accepted');
  const incoming = friendships.filter((f) => f.status === 'pending' && f.addressee_id === me);
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requester_id === me);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError(null);
    setSearchResults(null);
    if (!query.trim() || !me) return;
    setSearching(true);
    try {
      const r = await searchUsers(query, me);
      if (!r.ok) {
        setSearchError('message' in r ? r.message : 'No se pudo buscar.');
        return;
      }
      setSearchResults('data' in r ? r.data : []);
    } finally {
      setSearching(false);
    }
  };

  const handleAction = async (friendshipId: string, kind: 'accept' | 'remove') => {
    setSending((prev) => new Set([...prev, friendshipId]));
    try {
      if (kind === 'accept') await acceptRequest(friendshipId);
      else await removeFriendship(friendshipId);
    } finally {
      setSending((prev) => {
        const next = new Set(prev);
        next.delete(friendshipId);
        return next;
      });
    }
  };

  const handleSend = async (userId: string) => {
    if (!me) return;
    setSending((prev) => new Set([...prev, userId]));
    try {
      await sendRequest(me, userId);
    } finally {
      setSending((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Amigos</h1>
          <p className="page__lead">
            Conecta con otros entrenadores para visitar sus Hall of Fame y comparar resultados.
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="panel form">
        <h2>Buscar entrenadores</h2>
        <div className="actions">
          <input
            type="search"
            placeholder="Nombre de usuario (mín. 3 caracteres)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <button
            type="submit"
            className="btn btn--primary"
            disabled={searching || query.trim().length < 3}
          >
            <SearchIcon size={15} />
            <span>{searching ? 'Buscando…' : 'Buscar'}</span>
          </button>
        </div>
        {searchError && <p role="alert" className="msg msg--error">{searchError}</p>}

        {searchResults && searchResults.length > 0 && (
          <ul className="list">
            {searchResults.map((u) => {
              const rel = me ? relationOf(friendships, me, u.id) : { relation: 'none' as const };
              return (
                <li key={u.id} className="item">
                  <div className="actions">
                    <span className="avatar" aria-hidden="true">
                      {u.avatar_url ? <img src={u.avatar_url} alt="" /> : initialsOf(u.display_name)}
                    </span>
                    <div>
                      <h3>{u.display_name}</h3>
                      <p className="muted small">@{u.username}</p>
                    </div>
                  </div>
                  <div className="actions">
                    {rel.relation === 'none' && (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => void handleSend(u.id)}
                        disabled={sending.has(u.id)}
                      >
                        {sending.has(u.id) ? 'Enviando…' : 'Enviar solicitud'}
                      </button>
                    )}
                    {rel.relation === 'sent' && <span className="pill">Solicitud enviada</span>}
                    {rel.relation === 'received' && rel.id && (
                      <>
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => void handleAction(rel.id!, 'accept')}
                          disabled={sending.has(rel.id)}
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => void handleAction(rel.id!, 'remove')}
                          disabled={sending.has(rel.id)}
                        >
                          Rechazar
                        </button>
                      </>
                    )}
                    {rel.relation === 'friends' && (
                      <Link to={`/amigos/${u.id}`} className="btn btn--secondary btn--sm">
                        Ver perfil
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {searchResults && searchResults.length === 0 && (
          <p className="muted small">No se encontró ningún entrenador con ese nombre.</p>
        )}
      </form>

      {(incoming.length > 0 || outgoing.length > 0) && (
        <div className="stack">
          <h2>Solicitudes pendientes ({incoming.length + outgoing.length})</h2>
          <ul className="list">
            {incoming.map((f) => {
              const p = profiles.find((x) => x.id === f.requester_id);
              return (
                <li key={f.id} className="item">
                  <div className="actions">
                    <span className="avatar" aria-hidden="true">{initialsOf(p?.display_name)}</span>
                    <div>
                      <h3>{p?.display_name ?? 'Entrenador'}</h3>
                      <p className="muted small">@{p?.username ?? f.requester_id} · Quiere ser tu amigo</p>
                    </div>
                  </div>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => void handleAction(f.id, 'accept')}
                      disabled={sending.has(f.id)}
                    >
                      Aceptar
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => void handleAction(f.id, 'remove')}
                      disabled={sending.has(f.id)}
                    >
                      Rechazar
                    </button>
                  </div>
                </li>
              );
            })}
            {outgoing.map((f) => {
              const p = profiles.find((x) => x.id === f.addressee_id);
              return (
                <li key={f.id} className="item">
                  <div className="actions">
                    <span className="avatar" aria-hidden="true">{initialsOf(p?.display_name)}</span>
                    <div>
                      <h3>{p?.display_name ?? 'Entrenador'}</h3>
                      <p className="muted small">@{p?.username ?? f.addressee_id} · Solicitud enviada</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => void handleAction(f.id, 'remove')}
                    disabled={sending.has(f.id)}
                  >
                    Cancelar
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="section-head">
        <h2>Tus amistades ({accepted.length})</h2>
      </div>
      {accepted.length === 0 ? (
        <EmptyState
          icon={<UsersIcon size={24} />}
          title="No tienes amistades todavía"
          description="Busca el nombre de usuario de tus amigos para compartir aventuras y ver sus vitrinas."
        />
      ) : (
        <ul className="list">
          {accepted.map((f) => {
            const other = f.requester_id === me ? f.addressee_id : f.requester_id;
            const p = profiles.find((x) => x.id === other);
            return (
              <li key={f.id} className="item">
                <div className="actions">
                  <span className="avatar" aria-hidden="true">
                    {p?.avatar_url ? <img src={p.avatar_url} alt="" /> : initialsOf(p?.display_name)}
                  </span>
                  <div>
                    <h3>
                      <Link to={`/amigos/${other}`}>{p?.display_name ?? 'Entrenador'}</Link>
                    </h3>
                    <p className="muted small">@{p?.username ?? other}</p>
                  </div>
                </div>
                <div className="actions">
                  <Link to={`/amigos/${other}`} className="btn btn--secondary btn--sm">Ver Hall</Link>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => void handleAction(f.id, 'remove')}
                    disabled={sending.has(f.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
