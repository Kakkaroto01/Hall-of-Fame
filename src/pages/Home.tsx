import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, type LocalRow } from '../db/local';
import { STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { triggerHallDoorsReplay } from '../ui/HallDoors';
import { EmptyState } from '../ui/EmptyState';
import { LockeCard } from '../ui/LockeCard';
import { AmbientMotes } from '../ui/AmbientMotes';
import { CountUp, Reveal } from '../ui/motion';
import { ArrowLeftIcon, PlayIcon, PlusIcon, SparklesIcon, SwordsIcon, TrophyIcon } from '../ui/Icons';

export function Home() {
  const { session, profile } = useAuth();
  const me = session?.uid ?? null;
  const { resolveLockeGame, resolveForm, speciesNameOf } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [allLockes, allEntries] = await Promise.all([
      db.locke.filter((l) => !l.deleted_at && (!me || l.owner_id === me || !l.owner_id)).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    const myLockeIds = new Set(allLockes.map((l) => l.id));
    const myEntries = allEntries.filter((e) => myLockeIds.has(e.locke_id as string));
    const sorted = [...allLockes].sort((a, b) =>
      String(b.started_on ?? b.updated_at ?? '').localeCompare(String(a.started_on ?? a.updated_at ?? '')),
    );
    return { lockes: sorted, entries: myEntries };
  }, [me]);

  const lockes = data?.lockes ?? [];
  const entries = data?.entries ?? [];
  const active = lockes.filter((l) => l.status === 'in_progress');
  const won = lockes.filter((l) => l.status === 'won');
  const spotlight = active[0] ?? lockes[0] ?? null;
  const spotlightMeta = spotlight ? resolveLockeGame(spotlight) : null;

  const entriesByLocke = new Map<string, LocalRow[]>();
  for (const e of entries) {
    const lid = String(e.locke_id ?? '');
    const list = entriesByLocke.get(lid) ?? [];
    list.push(e);
    entriesByLocke.set(lid, list);
  }

  const speciesInfoOf = (entry: LocalRow) => {
    const form = resolveForm(entry.form_id as string | undefined, entry);
    return { pokeapiId: form?.pokeapi_id ?? 0, label: speciesNameOf(form) };
  };

  const playedGames = Array.from(
    lockes
      .reduce((acc, l) => {
        const gm = resolveLockeGame(l);
        const key = gm.versionId ?? gm.gameId;
        if (!key || !gm.gameName) return acc;
        const label =
          gm.versionLabel && gm.versionLabel !== gm.gameName && !gm.gameId?.startsWith('hr-')
            ? `Pokémon ${gm.versionLabel}`
            : gm.gameName;
        const cur = acc.get(key);
        if (cur) cur.count += 1;
        else {
          acc.set(key, {
            id: key,
            name: label,
            accent: gm.accent,
            coverUrl: gm.coverUrl,
            generation: gm.generation,
            count: 1,
          });
        }
        return acc;
      }, new Map<string, { id: string; name: string; accent: string; coverUrl: string | null; generation: number | null; count: number }>())
      .values(),
  );

  return (
    <section className="page">
      <header className="home-banner">
        <AmbientMotes count={7} />
        <div className="home-banner__content">
          <span className="home-banner__eyebrow">
            <TrophyIcon size={14} />
            <span>Archivo Personal de Campeones</span>
          </span>
          <h1>Hola, {profile?.display_name ?? 'Entrenador'}</h1>
          <p className="home-banner__lead">
            Reúne cada Nuzlocke, tus equipos campeones de la Liga y la historia de los Pokémon que marcaron cada partida.
          </p>
          <div className="home-banner__actions">
            <Link to="/lockes/nuevo" className="btn btn--gold">
              <PlusIcon size={16} />
              <span>Nuevo locke</span>
            </Link>
            <button type="button" className="btn btn--on-dark" onClick={triggerHallDoorsReplay}>
              <PlayIcon size={15} />
              <span>Puertas del Salón</span>
            </button>
          </div>
        </div>

        <ul className="home-banner__stats" aria-label="Resumen de tu archivo">
          <li className="home-banner__stat">
            <span className="home-banner__stat-label">Lockes</span>
            <strong className="home-banner__stat-val"><CountUp value={lockes.length} /></strong>
          </li>
          <li className="home-banner__stat">
            <span className="home-banner__stat-label">En curso</span>
            <strong className="home-banner__stat-val"><CountUp value={active.length} /></strong>
          </li>
          <li className="home-banner__stat home-banner__stat--gold">
            <span className="home-banner__stat-label">Victorias</span>
            <strong className="home-banner__stat-val"><CountUp value={won.length} /></strong>
          </li>
          <li className="home-banner__stat">
            <span className="home-banner__stat-label">Pokémon</span>
            <strong className="home-banner__stat-val"><CountUp value={entries.length} /></strong>
          </li>
        </ul>
      </header>

      {spotlight && (
        <Reveal delay={0.08} className="panel panel--gold spotlight">
          <div className="spotlight__left">
            {spotlightMeta?.coverUrl && (
              <Link to={`/lockes/${spotlight.id}`} className="spotlight__cover" aria-hidden="true" tabIndex={-1}>
                <img src={spotlightMeta.coverUrl} alt="" />
              </Link>
            )}
            <div className="stack" style={{ gap: 6, minWidth: 0 }}>
              <span className="spotlight__kicker">
                <SparklesIcon size={14} />
                <span>{spotlight.status === 'in_progress' ? 'Aventura en curso' : 'Última aventura'}</span>
              </span>
              <div className="actions">
                <h2>
                  <Link to={`/lockes/${spotlight.id}`} style={{ textDecoration: 'none' }}>
                    {String(spotlight.title ?? 'Sin título')}
                  </Link>
                </h2>
                {spotlightMeta?.gameName && (
                  <span className="game-pill" style={{ ['--game-accent' as string]: spotlightMeta.accent }}>
                    <span className="game-pill__dot" />
                    <span>{spotlightMeta.gameName}</span>
                    {spotlightMeta.generation && <span>· Gen {spotlightMeta.generation}</span>}
                  </span>
                )}
              </div>
              <p className="muted small" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 6px' }}>
                {[
                  spotlightMeta?.versionLabel,
                  STATUS_LABEL[(spotlight.status as LockeStatus) ?? 'in_progress'] ?? String(spotlight.status ?? ''),
                  `${(entriesByLocke.get(spotlight.id) ?? []).length} Pokémon`,
                ]
                  .filter(Boolean)
                  .map((part, idx) => (
                    <span key={idx} style={{ whiteSpace: 'nowrap' }}>
                      {idx > 0 ? `· ${part}` : part}
                    </span>
                  ))}
              </p>
            </div>
          </div>
          <div className="spotlight__actions">
            <Link to={`/lockes/${spotlight.id}/pokemon/nuevo`} className="btn btn--primary btn--sm spotlight__primary">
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
        </Reveal>
      )}

      {playedGames.length > 0 && (
        <Reveal delay={0.14} className="panel">
          <div className="section-head">
            <h2 className="section-title">Estantería de ediciones jugadas</h2>
            <Link to="/lockes" className="btn btn--ghost btn--sm">
              <span>Explorar carrusel</span>
              <ArrowLeftIcon size={14} style={{ transform: 'rotate(180deg)' }} />
            </Link>
          </div>
          <ul className="game-shelf">
            {playedGames.map((g) => (
              <li key={g.id}>
                <Link
                  to={`/lockes?game=${encodeURIComponent(g.id)}`}
                  className="game-shelf__item"
                  style={{ ['--game-accent' as string]: g.accent }}
                >
                  <span className="game-shelf__thumb">
                    {g.coverUrl ? (
                      <img src={g.coverUrl} alt="" loading="lazy" />
                    ) : (
                      <span style={{ color: '#fff', fontSize: '0.62rem', fontWeight: 800 }}>
                        {g.generation ? `G${g.generation}` : 'HR'}
                      </span>
                    )}
                  </span>
                  <span className="game-shelf__info">
                    <span className="game-shelf__name">{g.name}</span>
                    <span className="game-shelf__meta">
                      {g.count} {g.count === 1 ? 'partida' : 'partidas'}
                      {g.generation ? ` · Gen ${g.generation}` : ''}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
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
          {lockes.slice(0, 6).map((l) => (
            <LockeCard
              key={l.id}
              locke={l}
              meta={resolveLockeGame(l)}
              entries={entriesByLocke.get(l.id) ?? []}
              speciesNameFor={speciesInfoOf}
              primaryHref={`/lockes/${l.id}`}
              hallHref={`/hall/${l.id}`}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
