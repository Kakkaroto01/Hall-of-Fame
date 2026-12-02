import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { EmptyState } from '../ui/EmptyState';
import { PlusIcon, TrophyIcon, UsersIcon } from '../ui/Icons';

export function HallList() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { gameLabelOf } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [lockes, entries] = await Promise.all([
      db.locke.filter((l) => !l.deleted_at).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    return { lockes, entries };
  }, []);

  const lockes = data?.lockes ?? [];
  const entries = data?.entries ?? [];
  const mine = lockes.filter((l) => l.owner_id === me || (!l.owner_id && me));
  const others = lockes.filter((l) => l.owner_id !== me && l.owner_id != null);

  const countOf = (id: string) => entries.filter((e) => e.locke_id === id).length;

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Hall of Fame</h1>
          <p className="page__lead">
            Revive tus aventuras terminadas o en curso en formato Salón de la Fama y visita los de tus amigos.
          </p>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title">
          <TrophyIcon size={18} />
          <span>Tus salones</span>
        </h2>
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Todavía no tienes ningún Hall of Fame"
          description="Crea tu primer locke y añade a tu equipo para inaugurar tu vitrina de campeones."
          action={
            <Link to="/lockes/nuevo" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Crear locke</span>
            </Link>
          }
        />
      ) : (
        <ul className="list">
          {mine.map((l) => {
            const meta = gameLabelOf(l.game_version_id as string | undefined);
            const status = (l.status as LockeStatus) ?? 'in_progress';
            return (
              <li key={l.id} className="item">
                <div className="item__main">
                  <div className="actions">
                    <h3>
                      <Link to={`/hall/${l.id}`}>{String(l.title ?? 'Sin título')}</Link>
                    </h3>
                    <span className="pill" data-status={status}>
                      {STATUS_LABEL[status] ?? status}
                    </span>
                  </div>
                  <p className="muted small">
                    {[meta.gameName, meta.versionLabel, `${countOf(l.id)} Pokémon`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="actions">
                  <Link to={`/hall/${l.id}`} className="btn btn--gold btn--sm">
                    <TrophyIcon size={14} />
                    <span>Ver Hall</span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {others.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: 8 }}>
            <h2 className="section-title">
              <UsersIcon size={18} />
              <span>De tus amigos</span>
            </h2>
          </div>
          <ul className="list">
            {others.map((l) => {
              const meta = gameLabelOf(l.game_version_id as string | undefined);
              const status = (l.status as LockeStatus) ?? 'in_progress';
              return (
                <li key={l.id} className="item">
                  <div className="item__main">
                    <div className="actions">
                      <h3>
                        <Link to={`/hall/${l.id}`}>{String(l.title ?? 'Sin título')}</Link>
                      </h3>
                      <span className="pill" data-status={status}>
                        {STATUS_LABEL[status] ?? status}
                      </span>
                    </div>
                    <p className="muted small">
                      {[meta.gameName, meta.versionLabel, 'De otro entrenador'].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="actions">
                    <Link to={`/hall/${l.id}`} className="btn btn--secondary btn--sm">
                      <TrophyIcon size={14} />
                      <span>Visitar Hall</span>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
