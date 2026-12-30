import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type LocalRow } from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { resolveMoveInfo } from '../catalog/moves';
import { hallAnimatedCandidates, type SpriteSet } from '../catalog/sprites';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { stageOrderIndex } from '../domain/stages';
import { RESULT_OPTIONS, STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { PokemonCard } from '../ui/PokemonCard';
import { useSprite } from '../ui/useSprite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { TypeBadge } from '../ui/TypeBadge';
import { TypeIcon } from '../ui/TypeIcon';
import { Medal } from '../ui/Medal';
import { AmbientMotes } from '../ui/AmbientMotes';
import { CardDeal } from '../ui/motion';
import { TYPE_NAME_ES, isLightType, typeSolidFor } from '../ui/typeStyle';
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  CrownIcon,
  PlayIcon,
  SkullIcon,
  SparkleDotIcon,
  TrophyIcon,
} from '../ui/Icons';

function CeremonySprite({
  pokeapiId,
  spriteSet,
  generation,
  shiny,
  label,
  className,
}: {
  pokeapiId: number;
  spriteSet: SpriteSet;
  generation: number | null;
  shiny: boolean;
  label: string;
  className?: string;
}) {
  const { urls, pixelated } = useMemo(
    () => hallAnimatedCandidates({ pokeapiId, set: spriteSet, generation, shiny }),
    [pokeapiId, spriteSet, generation, shiny],
  );
  const { url, onError } = useSprite(urls);
  if (!url) return <div className="parade__ph">{label.slice(0, 2).toUpperCase()}</div>;
  return (
    <img
      src={url}
      alt={label}
      className={className}
      data-pixelated={pixelated && !url.includes('/other/showdown/') && !url.includes('/other/home/')}
      onError={onError}
    />
  );
}

export function HallOfFame() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const [showParade, setShowParade] = useState(true);
  const [step, setStep] = useState<number>(0);
  const [paused, setPaused] = useState(false);

  const { medalsOf, members } = useAwards(lockeId);
  const { names: esNames, resolveForm, resolveLockeGame, speciesNameOf, cardForEntry } = useCatalogMaps();
  const [enNames, setEnNames] = useState<NameTables | null>(null);

  useEffect(() => {
    let alive = true;
    loadNames('en').then((t) => {
      if (alive) setEnNames(t);
    });
    return () => {
      alive = false;
    };
  }, []);

  const data = useLiveQuery(async () => {
    const [locke, entries, snapshots] = await Promise.all([
      db.locke.get(lockeId),
      db.pokemon_entry.where('locke_id').equals(lockeId).filter((e) => !e.deleted_at).toArray(),
      db.stage_snapshot.where('locke_id').equals(lockeId).toArray(),
    ]);
    const sortedSnaps = [...snapshots].sort(
      (a, b) =>
        stageOrderIndex(a.label) - stageOrderIndex(b.label) ||
        String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
    );
    return { locke: locke ?? null, entries, snapshots: sortedSnaps };
  }, [lockeId]);

  const locke = data?.locke ?? null;
  const entries = data?.entries ?? [];
  const snapshots = data?.snapshots ?? [];

  const teamIds = useMemo(() => new Set(members.map((m) => m.entry_id)), [members]);
  const leagueTeam = useMemo(() => entries.filter((e) => teamIds.has(e.id)), [entries, teamIds]);

  const paradeList: LocalRow[] = useMemo(() => {
    if (leagueTeam.length > 0) return leagueTeam;
    const latestSnap = snapshots[snapshots.length - 1];
    if (latestSnap?.team && latestSnap.team.length > 0) return latestSnap.team;
    if (latestSnap && Array.isArray(latestSnap.entry_ids) && latestSnap.entry_ids.length > 0) {
      const matched = latestSnap.entry_ids
        .map((eid) => entries.find((e) => e.id === eid))
        .filter((x): x is LocalRow => Boolean(x));
      if (matched.length > 0) return matched;
    }
    return entries.slice(0, 6);
  }, [leagueTeam, snapshots, entries]);

  useEffect(() => {
    setStep(0);
    setPaused(false);
    setShowParade(true);
  }, [lockeId]);

  const isFinale = step >= paradeList.length;

  useEffect(() => {
    if (!showParade || paradeList.length === 0 || paused || isFinale) return;
    const t = window.setTimeout(() => {
      setStep((s) => Math.min(paradeList.length, s + 1));
    }, 3400);
    return () => window.clearTimeout(t);
  }, [showParade, paradeList.length, paused, step, isFinale]);

  useEffect(() => {
    if (!showParade || paradeList.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowParade(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setStep((s) => Math.min(paradeList.length, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setStep((s) => Math.max(0, s - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showParade, paradeList.length]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Preparando Salón de la Fama…</p>
      </section>
    );
  }

  if (!locke) {
    return (
      <section className="page">
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Salón no encontrado"
          description="Este locke no existe o fue enviado a la papelera."
          action={<Link to="/hall" className="btn btn--primary">Volver a Hall of Fame</Link>}
        />
      </section>
    );
  }

  const meta = resolveLockeGame(locke);
  const status = (locke.status as LockeStatus) ?? 'in_progress';
  const resultLabel = RESULT_OPTIONS.find((r) => r.result === locke.result)?.label;
  const others = entries.filter((e) => !teamIds.has(e.id) && e.status !== 'dead');
  const fallen = entries.filter((e) => !teamIds.has(e.id) && e.status === 'dead');

  const isMvpOf = (entryId: string) =>
    medalsOf(entryId).some((m) => m.key === 'league_mvp' || m.key === 'game_mvp' || m.key === 'series_mvp');

  if (showParade && paradeList.length > 0) {
    const activeMon = !isFinale ? paradeList[step] : null;
    const activeForm = activeMon ? resolveForm(activeMon.form_id as string, activeMon) : undefined;
    const activeSpecies = activeForm ? speciesNameOf(activeForm) : activeMon ? speciesNameOf(undefined, undefined) : '';
    const activeTitle = activeMon ? (activeMon.nickname as string | null) || activeSpecies : '';
    const activeTypes = activeForm ? [activeForm.type1, activeForm.type2].filter((t): t is string => Boolean(t)) : [];
    const activeMoves = activeMon ? ((activeMon.moves as string[] | null) ?? []).filter(Boolean).slice(0, 4) : [];
    const activeShiny = Boolean(activeMon?.is_shiny);
    const activeMvp = activeMon ? isMvpOf(String(activeMon.id)) : false;
    const activeAnim = activeMon
      ? hallAnimatedCandidates({
          pokeapiId: activeForm?.pokeapi_id ?? 0,
          set: meta.spriteSet,
          generation: meta.generation,
          shiny: activeShiny,
        })
      : null;

    return (
      <section className="parade" role="dialog" aria-modal="true" aria-label="Presentación del Hall of Fame">
        <AmbientMotes count={7} />
        <header className="parade__top">
          <p className="parade__kicker">Salón de la Fama</p>
          <h1 className="parade__title">{String(locke.title ?? 'Hall of Fame')}</h1>
          {(meta.gameName || meta.consoleLabel) && (
            <p className="parade__sub">
              {[meta.gameName, meta.versionLabel, meta.consoleLabel].filter(Boolean).join(' · ')}
            </p>
          )}
        </header>

        {activeMon && activeAnim ? (
          <div
            key={`${step}-${String(activeMon.id)}`}
            className="parade__spotlight"
            style={{ ['--mon-tint' as string]: typeSolidFor(activeTypes[0] ?? null) }}
          >
            <div className="parade__spotlight-head">
              <span className="parade__counter">
                Campeón {step + 1} / {paradeList.length}
              </span>
              <span className="parade__style-tag">{activeAnim.styleLabel}</span>
            </div>

            <div className="parade__pedestal">
              <div className="parade__ring" aria-hidden="true" />
              <CeremonySprite
                pokeapiId={activeForm?.pokeapi_id ?? 0}
                spriteSet={meta.spriteSet}
                generation={meta.generation}
                shiny={activeShiny}
                label={activeTitle}
                className="parade__hero-img"
              />
            </div>

            <div>
              <h2 className="parade__mon-title">{activeTitle}</h2>
              <p className="parade__mon-sub">
                {[
                  activeMon.nickname && activeSpecies ? activeSpecies : null,
                  activeMon.level != null ? `Nv. ${String(activeMon.level)}` : null,
                  activeMon.nature ? String(activeMon.nature) : null,
                  activeMon.ability ? String(activeMon.ability) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>

            <div className="actions" style={{ justifyContent: 'center' }}>
              {activeTypes.map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
              {activeShiny && (
                <span className="parade__mvp">
                  <SparkleDotIcon size={12} />
                  <span>Variocolor</span>
                </span>
              )}
              {activeMvp && (
                <span className="parade__mvp">
                  <CrownIcon size={12} />
                  <span>MVP</span>
                </span>
              )}
            </div>

            {activeMoves.length > 0 && (
              <ul className="parade__moves" aria-label="Movimientos">
                {activeMoves.map((mv, idx) => {
                  const info = resolveMoveInfo(mv, esNames, enNames);
                  const mType = info.type ?? 'normal';
                  const mTypeEs = info.type ? (TYPE_NAME_ES[info.type] ?? info.type) : 'Normal';
                  return (
                    <li
                      key={`${mv}-${idx}`}
                      className="parade__move"
                      data-ink={isLightType(mType) ? 'dark' : 'light'}
                      style={{ ['--move-color' as string]: typeSolidFor(mType) }}
                      title={mTypeEs}
                    >
                      <TypeIcon type={mType} size={16} framed={false} />
                      <span>{mv}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div>
            <p className="parade__sub" style={{ marginBottom: 6 }}>
              ¡Equipo completo presentado!
            </p>
            <ul className="parade__row">
              {paradeList.map((e, i) => {
                const form = resolveForm(e.form_id as string, e);
                const label = (e.nickname as string | null) || speciesNameOf(form);
                const mvp = isMvpOf(String(e.id));
                return (
                  <li key={String(e.id)} style={{ ['--i' as string]: String(i) }}>
                    <CeremonySprite
                      pokeapiId={form?.pokeapi_id ?? 0}
                      spriteSet={meta.spriteSet}
                      generation={meta.generation}
                      shiny={Boolean(e.is_shiny)}
                      label={label}
                    />
                    <span className="parade__name">{label}</span>
                    {mvp && (
                      <span className="parade__mvp">
                        <CrownIcon size={12} />
                        <span>MVP</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <footer className="parade__controls">
          <div className="parade__dots" role="tablist" aria-label="Campeones del desfile">
            {paradeList.map((e, i) => (
              <button
                key={String(e.id)}
                type="button"
                className="parade__dot"
                aria-current={step === i}
                aria-label={`Ver campeón ${i + 1}`}
                onClick={() => {
                  setPaused(true);
                  setStep(i);
                }}
              />
            ))}
            <button
              type="button"
              className="parade__dot"
              aria-current={isFinale}
              aria-label="Ver foto grupal final"
              onClick={() => {
                setPaused(true);
                setStep(paradeList.length);
              }}
            />
          </div>

          <div className="actions" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn--on-dark btn--sm"
              disabled={step === 0}
              onClick={() => {
                setPaused(true);
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              <ArrowLeftIcon size={14} />
              <span>Anterior</span>
            </button>
            {!isFinale && (
              <button
                type="button"
                className="btn btn--on-dark btn--sm"
                onClick={() => setPaused((p) => !p)}
              >
                <PlayIcon size={14} />
                <span>{paused ? 'Reanudar' : 'Pausar'}</span>
              </button>
            )}
            {!isFinale && (
              <button
                type="button"
                className="btn btn--on-dark btn--sm"
                onClick={() => {
                  setPaused(true);
                  setStep((s) => Math.min(paradeList.length, s + 1));
                }}
              >
                <span>Siguiente</span>
                <ChevronRightIcon size={14} />
              </button>
            )}
            <button type="button" className="btn btn--gold" onClick={() => setShowParade(false)}>
              <TrophyIcon size={15} />
              <span>Entrar a la vitrina</span>
            </button>
          </div>
          <p className="small" style={{ color: '#94a3b8' }}>
            Usa ← / → para cambiar de Pokémon · Espacio para pausar · Esc para entrar a la vitrina
          </p>
        </footer>
      </section>
    );
  }

  const renderCard = (e: (typeof entries)[number], idx = 0) => {
    const medals = medalsOf(e.id);
    const mvp = isMvpOf(e.id);
    return (
      <CardDeal key={e.id} index={idx} className="cardwrap">
        {mvp && (
          <p className="mvp-tag">
            <CrownIcon size={13} />
            <span>MVP</span>
          </p>
        )}
        <PokemonCard data={cardForEntry(e, locke, medals)} detailHref={`/lockes/${lockeId}/pokemon/${e.id}`} />
      </CardDeal>
    );
  };

  return (
    <section className="page page--wide hall">
      <Breadcrumbs
        items={[
          { label: 'Hall of Fame', to: '/hall' },
          { label: String(locke.title ?? 'Salón') },
        ]}
      />

      <div className="hall__hero">
        <AmbientMotes count={7} />
        <div className="page__head">
          <div className="page__title-group">
            <div className="actions">
              <h1>{String(locke.title ?? 'Hall of Fame')}</h1>
              {meta.gameName && (
                <span className="game-pill" style={{ ['--game-accent' as string]: meta.accent }}>
                  <span className="game-pill__dot" />
                  <span>{meta.gameName}</span>
                  {meta.generation && <span>· Gen {meta.generation}</span>}
                </span>
              )}
              <span className="pill" data-status={status}>{STATUS_LABEL[status] ?? status}</span>
              {resultLabel && <span className="pill pill--gold">{resultLabel}</span>}
            </div>
            <p className="muted small">
              {[
                meta.versionLabel,
                meta.consoleLabel,
                locke.started_on ? `Inicio: ${new Date(String(locke.started_on)).toLocaleDateString('es-ES')}` : null,
                locke.finished_on ? `Fin: ${new Date(String(locke.finished_on)).toLocaleDateString('es-ES')}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="page__actions">
            {paradeList.length > 0 && (
              <button
                type="button"
                className="btn btn--gold btn--sm"
                onClick={() => {
                  setStep(0);
                  setPaused(false);
                  setShowParade(true);
                }}
              >
                <PlayIcon size={14} />
                <span>Repetir ceremonia</span>
              </button>
            )}
            <Link to={`/lockes/${lockeId}`} className="btn btn--on-dark btn--sm">
              Gestionar locke
            </Link>
          </div>
        </div>

        <ul className="tally">
          <li><strong>{leagueTeam.length}</strong> en equipo de la Liga</li>
          <li><strong>{entries.length}</strong> fichas totales</li>
          <li><strong>{entries.filter((e) => e.status !== 'dead').length}</strong> vivos</li>
          <li><strong>{entries.filter((e) => e.status === 'dead').length}</strong> caídos</li>
        </ul>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="La vitrina aún está vacía"
          description="Añade Pokémon a este locke para exhibirlos en su Hall of Fame."
          action={<Link to={`/lockes/${lockeId}`} className="btn btn--primary">Ir al locke</Link>}
        />
      ) : (
        <>
          {leagueTeam.length > 0 && (
            <>
              <div className="section-head">
                <h2 className="section-title section-title--gold">
                  <CrownIcon size={18} />
                  <span>Equipo Campeón de la Liga</span>
                </h2>
              </div>
              <div className="cards cards--team">{leagueTeam.map(renderCard)}</div>
            </>
          )}

          {others.length > 0 && (
            <>
              <div className="section-head" style={{ marginTop: 10 }}>
                <h2 className="section-title">
                  <TrophyIcon size={18} />
                  <span>{leagueTeam.length > 0 ? 'Otros compañeros destacados' : 'Equipo del locke'}</span>
                </h2>
              </div>
              <div className={others.length <= 6 ? 'cards cards--team' : 'cards'}>{others.map(renderCard)}</div>
            </>
          )}

          {fallen.length > 0 && (
            <section className="memorial-section" aria-label="Caídos honorables">
              <div className="section-head">
                <div>
                  <h2 className="section-title">
                    <SkullIcon size={18} />
                    <span>Caídos honorables ({fallen.length})</span>
                  </h2>
                  <p className="muted small">
                    Compañeros que dieron todo en la aventura y permanecen en la memoria del Salón.
                  </p>
                </div>
              </div>
              <ul className="memorial-grid">
                {fallen.map((e) => {
                  const form = resolveForm(e.form_id as string, e);
                  const species = speciesNameOf(form);
                  const title = (e.nickname as string | null) || species;
                  const medals = medalsOf(e.id);
                  const types = form ? [form.type1, form.type2].filter((t): t is string => Boolean(t)) : [];
                  return (
                    <li key={e.id}>
                      <Link to={`/lockes/${lockeId}/pokemon/${e.id}`} className="memorial-card">
                        <div className="memorial-card__portrait">
                          <CeremonySprite
                            pokeapiId={form?.pokeapi_id ?? 0}
                            spriteSet={meta.spriteSet}
                            generation={meta.generation}
                            shiny={Boolean(e.is_shiny)}
                            label={title}
                          />
                        </div>
                        <div className="memorial-card__body">
                          <div className="memorial-card__head">
                            <h3>{title}</h3>
                            {e.level != null && <span className="memorial-card__lvl num">NV. {String(e.level)}</span>}
                          </div>
                          <p className="memorial-card__sub">
                            {[
                              e.nickname ? species : null,
                              e.stage_label ? `Etapa: ${String(e.stage_label)}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || 'Caído en combate'}
                          </p>
                          {Boolean(e.death_note) && (
                            <p className="memorial-card__quote">«{String(e.death_note)}»</p>
                          )}
                          <div className="actions" style={{ gap: 6, marginTop: 2 }}>
                            {types.map((t) => (
                              <TypeIcon key={t} type={t} size={15} />
                            ))}
                            {medals.map((m, idx) => (
                              <Medal key={`${m.key}-${idx}`} medalKey={m.key} label={m.label} size={20} />
                            ))}
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
