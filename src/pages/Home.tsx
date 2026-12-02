import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { EmptyState } from '../ui/EmptyState';
import { ArrowLeftIcon, PlusIcon, SparklesIcon, SwordsIcon, TrophyIcon } from '../ui/Icons';

export function Home() {
  const { profile } = useAuth();
  const { gameLabelOf } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [allLockes, allEntries] = await Promise.all([
      db.locke.filter((l) => !l.deleted_at).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    const sorted = [...allLockes].sort((a, b) =>
      String(b.started_on ?? b.updated_at ?? '').localeCompare(String(a.started_on ?? a.updated_at ?? '')),
    );
    return { lockes: sorted, entries: allEntries };
  }, []);

  const lockes = data?.lockes ?? [];
  const entries = data?.entries ?? [];
  const active = lockes.filter((l) => l.status === 'in_progress');
  const won = lockes.filter((l) => l.status === 'won');
  const spotlight = active[0] ?? lockes[0] ?? null;
  const spotlightMeta = spotlight ? gameLabelOf(spotlight.game_version_id as string | undefined) : null;

  const entryCountOf = (lockeId: string) => entries.filter((e) => e.locke_id === lockeId).length;

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Hola, {profile?.display_name ?? 'Entrenador'}</h1>
          <p className="page__lead">
            Tu archivo personal de Nuzlockes, equipos de la Liga y Pokémon legendarios.
          </p>
        </div>
        <div className="page__actions">
          <Link to="/lockes/nuevo" className="btn btn--primary">
            <PlusIcon size={16} />
            <span>Nuevo locke</span>
          </Link>
        </div>
      </div>

      <ul className="kpi-grid">
        <li className="kpi">
          <span className="kpi__label">Lockes registrados</span>
          <strong className="kpi__value">{lockes.length}</strong>
        </li>
        <li className="kpi">
          <span className="kpi__label">En curso</span>
          <strong className="kpi__value">{active.length}</strong>
        </li>
        <li className="kpi kpi--gold">
          <span className="kpi__label">Victorias</span>
          <strong className="kpi__value">{won.length}</strong>
        </li>
        <li className="kpi">
          <span className="kpi__label">Pokémon guardados</span>
          <strong className="kpi__value">{entries.length}</strong>
        </li>
      </ul>

      {spotlight && (
        <div className="panel panel--gold spotlight">
          <div className="stack" style={{ gap: 6 }}>
            <span className="spotlight__kicker">
              <SparklesIcon size={14} />
              <span>{spotlight.status === 'in_progress' ? 'Aventura en curso' : 'Última aventura'}</span>
            </span>
            <h2>
              <Link to={`/lockes/${spotlight.id}`} style={{ textDecoration: 'none' }}>
                {String(spotlight.title ?? 'Sin título')}
              </Link>
            </h2>
            <p className="muted small">
              {[
                spotlightMeta?.gameName,
                spotlightMeta?.versionLabel,
                STATUS_LABEL[(spotlight.status as LockeStatus) ?? 'in_progress'] ?? String(spotlight.status ?? ''),
                `${entryCountOf(spotlight.id)} Pokémon`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="actions">
            <Link to={`/lockes/${spotlight.id}/pokemon/nuevo`} className="btn btn--primary btn--sm">
              <PlusIcon size={15} />
              <span>Añadir Pokémon</span>
            </Link>
            <Link to={`/lockes/${spotlight.id}`} className="btn btn--secondary btn--sm">
              <span>Ver locke</span>
            </Link>
            <Link to={`/hall/${spotlight.id}`} className="btn btn--gold btn--sm">
              <TrophyIcon size={15} />
              <span>Hall of Fame</span>
            </Link>
          </div>
        </div>
      )}

      <div className="section-head">
        <h2 className="section-title">
          <SwordsIcon size={18} />
          <span>Tus lockes recientes</span>
        </h2>
        {lockes.length > 0 && (
          <Link to="/lockes" className="btn btn--ghost btn--sm">
            <span>Ver todos</span>
            <ArrowLeftIcon size={14} style={{ transform: 'rotate(180deg)' }} />
          </Link>
        )}
      </div>

      {lockes.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Aún no tienes ninguna aventura"
          description="Crea tu primer locke para registrar tu equipo, tus caídos y coronar a tus campeones en el Hall of Fame."
          action={
            <Link to="/lockes/nuevo" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Crear primer locke</span>
            </Link>
          }
        />
      ) : (
        <ul className="list">
          {lockes.slice(0, 6).map((l) => {
            const meta = gameLabelOf(l.game_version_id as string | undefined);
            const status = (l.status as LockeStatus) ?? 'in_progress';
            const started = l.started_on ? new Date(String(l.started_on)).toLocaleDateString('es-ES') : null;
            return (
              <li key={l.id} className="item">
                <div className="item__main">
                  <div className="actions">
                    <h3>
                      <Link to={`/lockes/${l.id}`}>{String(l.title ?? 'Sin título')}</Link>
                    </h3>
                    <span className="pill" data-status={status}>
                      {STATUS_LABEL[status] ?? status}
                    </span>
                  </div>
                  <p className="muted small">
                    {[meta.gameName, meta.versionLabel, started, `${entryCountOf(l.id)} Pokémon`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="actions">
                  <Link to={`/hall/${l.id}`} className="btn btn--ghost btn--sm">
                    <TrophyIcon size={14} />
                    <span>Hall</span>
                  </Link>
                  <Link to={`/lockes/${l.id}`} className="btn btn--secondary btn--sm">
                    Abrir
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
