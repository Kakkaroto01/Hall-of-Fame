import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { removeFriendship } from '../social/friends';
import { STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { TrophyIcon, UsersIcon } from '../ui/Icons';

export function FriendProfile() {
  const { userId = '' } = useParams<{ userId: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const navigate = useNavigate();
  const { gameLabelOf } = useCatalogMaps();
  const [sending, setSending] = useState(false);

  const data = useLiveQuery(async () => {
    const [profile, friendships, lockes] = await Promise.all([
      db.profile_cache.get(userId),
      db.friendship.toArray(),
      db.locke.filter((l) => l.owner_id === userId && !l.deleted_at).toArray(),
    ]);
    return { profile: profile ?? null, friendships, lockes };
  }, [userId]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando perfil…</p>
      </section>
    );
  }

  const { profile, friendships, lockes } = data;
  if (!profile) {
    return (
      <section className="page">
        <EmptyState
          icon={<UsersIcon size={24} />}
          title="Perfil no disponible en caché"
          description="Sincroniza tus amistades para ver los datos de este entrenador."
          action={<Link to="/amigos" className="btn btn--primary">Volver a amigos</Link>}
        />
      </section>
    );
  }

  const f = friendships.find(
    (x) => (x.requester_id === me && x.addressee_id === userId) || (x.requester_id === userId && x.addressee_id === me),
  );
  const isFriend = f?.status === 'accepted';

  const remove = async () => {
    if (!f || !confirm(`¿Dejar de ser amigo de ${profile.display_name}?`)) return;
    setSending(true);
    try {
      await removeFriendship(f.id);
      navigate('/amigos');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Amigos', to: '/amigos' }, { label: profile.display_name }]} />

      <div className="page__head">
        <div className="actions">
          <span className="avatar" style={{ width: 48, height: 48, fontSize: '1rem' }} aria-hidden="true">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : profile.display_name.slice(0, 2).toUpperCase()}
          </span>
          <div className="page__title-group">
            <h1>{profile.display_name}</h1>
            <p className="muted small">@{profile.username}</p>
          </div>
        </div>
        <div className="page__actions">
          <Link to="/amigos" className="btn btn--secondary">Volver a amigos</Link>
          {isFriend && (
            <button type="button" className="btn btn--danger" onClick={() => void remove()} disabled={sending}>
              {sending ? 'Eliminando…' : 'Dejar de ser amigos'}
            </button>
          )}
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">
          <TrophyIcon size={18} />
          <span>Sus lockes compartidos (solo lectura)</span>
        </h2>
      </div>

      {!isFriend ? (
        <p className="muted">No sois amigos todavía.</p>
      ) : lockes.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Sin aventuras visibles"
          description="Este entrenador aún no ha compartido lockes con visibilidad «Amigos» o «Comunidad»."
        />
      ) : (
        <ul className="list">
          {lockes.map((l) => {
            const meta = gameLabelOf(l.game_version_id as string | undefined);
            const status = (l.status as LockeStatus) ?? 'in_progress';
            return (
              <li key={l.id} className="item">
                <div className="item__main">
                  <div className="actions">
                    <h3><Link to={`/hall/${l.id}`}>{String(l.title ?? 'Locke')}</Link></h3>
                    <span className="pill" data-status={status}>{STATUS_LABEL[status] ?? status}</span>
                  </div>
                  <p className="muted small">{[meta.gameName, meta.versionLabel].filter(Boolean).join(' · ')}</p>
                </div>
                <Link to={`/hall/${l.id}`} className="btn btn--gold btn--sm">
                  <TrophyIcon size={14} />
                  <span>Ver Hall</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
