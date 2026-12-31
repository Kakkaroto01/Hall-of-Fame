import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type LocalRow } from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { DISPLAY_LANG } from '../config';
import { spriteCandidates, type SpriteSet } from '../catalog/sprites';
import { getMegasForSpecies } from '../catalog/megas';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { stageOrderIndex } from '../domain/stages';
import { useSprite } from '../ui/useSprite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { TypeBadge } from '../ui/TypeBadge';
import { typeSolidFor } from '../ui/typeStyle';
import { EmptyState } from '../ui/EmptyState';
import { SparklesIcon, SwordsIcon, TrophyIcon } from '../ui/Icons';

function speciesIdOfRow(row: LocalRow, resolvedSpeciesId?: number | null): number | null {
  if (resolvedSpeciesId && resolvedSpeciesId > 0) return resolvedSpeciesId;
  const raw = typeof row.form_id === 'string' ? row.form_id.split(':')[0] : '';
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function FormSprite({
  pokeapiId,
  alt,
  set = 'home',
  shiny = false,
}: {
  pokeapiId: number;
  alt: string;
  set?: SpriteSet;
  shiny?: boolean;
}) {
  const candidates = useMemo(() => spriteCandidates({ pokeapiId, set, shiny }), [pokeapiId, set, shiny]);
  const { url, onError } = useSprite(candidates);
  return url ? (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={onError}
      style={{ width: 96, height: 96, objectFit: 'contain' }}
    />
  ) : (
    <div className="dex-card__sprite" style={{ width: 96, height: 96 }}>
      <span className="muted small">#{pokeapiId}</span>
    </div>
  );
}

interface LockeSpecimen {
  key: string;
  entryId: string;
  locke: LocalRow;
  entry: LocalRow;
  stageLabel: string | null;
  hasFullDetail: boolean;
}

export function PokedexDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const speciesId = Number(id);
  const [names, setNames] = useState<NameTables | null>(null);
  const [selectedLockeId, setSelectedLockeId] = useState<string>('');
  const { resolveForm, resolveLockeGame } = useCatalogMaps();

  useEffect(() => {
    loadNames(DISPLAY_LANG).then(setNames);
  }, []);

  const data = useLiveQuery(async () => {
    if (!Number.isFinite(speciesId) || speciesId <= 0) {
      return { species: null, forms: [], entries: [], lockes: [], snapshots: [] };
    }
    const [species, forms, entries, lockes, snapshots] = await Promise.all([
      db.species.get(speciesId),
      db.form.where('species_id').equals(speciesId).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
      db.locke.filter((l) => !l.deleted_at).toArray(),
      db.stage_snapshot.toArray(),
    ]);
    return { species: species ?? null, forms, entries, lockes, snapshots };
  }, [speciesId]);

  const specimens = useMemo<LockeSpecimen[]>(() => {
    if (!data) return [];
    const lockesById = new Map(data.lockes.map((l) => [l.id, l]));
    const matched = new Map<string, LockeSpecimen>();

    // Etiqueta de etapa más avanzada por cada entry en snapshots
    const latestStageByEntry = new Map<string, string>();
    const sortedSnaps = [...data.snapshots].sort(
      (a, b) =>
        stageOrderIndex(a.label) - stageOrderIndex(b.label) ||
        String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
    );
    for (const s of sortedSnaps) {
      for (const eid of s.entry_ids ?? []) {
        latestStageByEntry.set(eid, s.label);
      }
      for (const m of s.team ?? []) {
        if (m.id) latestStageByEntry.set(String(m.id), s.label);
      }
    }

    for (const e of data.entries) {
      const locke = lockesById.get(String(e.locke_id ?? ''));
      if (!locke) continue;
      const resolved = resolveForm(e.form_id as string | undefined, e);
      const sid = speciesIdOfRow(e, resolved?.species_id);
      if (sid !== speciesId) continue;

      const key = `${locke.id}:${e.id}`;
      matched.set(key, {
        key,
        entryId: String(e.id),
        locke,
        entry: e,
        stageLabel: (e.stage_label as string | undefined) ?? latestStageByEntry.get(String(e.id)) ?? null,
        hasFullDetail: true,
      });
    }

    // Respaldo: miembros que aparezcan en snapshots aunque no tengan fila independiente en pokemon_entry
    for (const s of sortedSnaps) {
      const locke = lockesById.get(String(s.locke_id ?? ''));
      if (!locke) continue;
      for (const m of s.team ?? []) {
        const resolved = resolveForm(m.form_id as string | undefined, m);
        const sid = speciesIdOfRow(m, resolved?.species_id);
        if (sid !== speciesId) continue;
        const eid = String(m.id ?? `${s.id}:${sid}`);
        const key = `${locke.id}:${eid}`;
        if (!matched.has(key)) {
          matched.set(key, {
            key,
            entryId: eid,
            locke,
            entry: m,
            stageLabel: s.label,
            hasFullDetail: data.entries.some((e) => e.id === eid),
          });
        }
      }
    }

    return Array.from(matched.values());
  }, [data, resolveForm, speciesId]);

  const lockesWithSpecies = useMemo(() => {
    const map = new Map<string, LocalRow>();
    for (const sp of specimens) {
      if (!map.has(sp.locke.id)) map.set(sp.locke.id, sp.locke);
    }
    return Array.from(map.values());
  }, [specimens]);

  const shownSpecimens = selectedLockeId
    ? specimens.filter((sp) => sp.locke.id === selectedLockeId)
    : specimens;

  const megas = useMemo(
    () => (Number.isFinite(speciesId) && speciesId > 0 ? getMegasForSpecies(speciesId) : []),
    [speciesId],
  );

  const primaryFallbackTypes = useMemo(() => {
    const first = shownSpecimens[0];
    if (!first) return [];
    const form = resolveForm(first.entry.form_id as string | undefined, first.entry);
    return [form?.type1, form?.type2].filter((t): t is string => Boolean(t));
  }, [resolveForm, shownSpecimens]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando especie…</p>
      </section>
    );
  }

  const fallbackName = names?.species[speciesId] ?? null;
  const species = data.species ?? (fallbackName ? { id: speciesId, name: fallbackName, generation: 0 } : null);
  const forms = data.forms;

  if (!species) {
    return (
      <section className="page">
        <EmptyState
          title="Especie no encontrada"
          action={<Link to="/pokedex" className="btn btn--primary">Volver al Pokédex</Link>}
        />
      </section>
    );
  }

  const displayName = names?.species[species.id] ?? species.name;

  return (
    <section className="page page--wide">
      <Breadcrumbs items={[{ label: 'Pokédex', to: '/pokedex' }, { label: `#${species.id} ${displayName}` }]} />

      <div className="page__head">
        <div className="page__title-group">
          <h1>#{String(species.id).padStart(4, '0')} {displayName}</h1>
          <p className="page__lead">
            {species.generation ? `Generación ${species.generation} · ` : ''}
            {specimens.length > 0
              ? `${specimens.length} ${specimens.length === 1 ? 'ejemplar registrado' : 'ejemplares registrados'} en ${lockesWithSpecies.length} ${lockesWithSpecies.length === 1 ? 'locke' : 'lockes'}`
              : `${forms.length} ${forms.length === 1 ? 'forma registrada' : 'formas registradas'}`}
          </p>
        </div>
        <Link to="/pokedex" className="btn btn--secondary">Volver al Pokédex</Link>
      </div>

      {/* Ejemplares del usuario agrupados/filtrables por locke */}
      <div className="panel">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <SwordsIcon size={18} />
              <span>Tus versiones según el locke ({specimens.length})</span>
            </h2>
            <p className="muted small">
              Consulta cada ejemplar de {displayName} con sus stats, movimientos y enlace directo a su aventura.
            </p>
          </div>
          {lockesWithSpecies.length > 1 && (
            <div className="seg" role="tablist" aria-label="Filtrar ejemplares por locke">
              <button
                type="button"
                role="tab"
                aria-selected={selectedLockeId === ''}
                onClick={() => setSelectedLockeId('')}
              >
                Todos ({specimens.length})
              </button>
              {lockesWithSpecies.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedLockeId === l.id}
                  onClick={() => setSelectedLockeId(l.id)}
                >
                  {String(l.title ?? 'Locke')}
                </button>
              ))}
            </div>
          )}
        </div>

        {shownSpecimens.length === 0 ? (
          <p className="muted small">
            Todavía no tienes ningún {displayName} registrado en tus lockes.
          </p>
        ) : (
          <ul className="dex-specimen-list">
            {shownSpecimens.map(({ key, entryId, locke, entry, stageLabel, hasFullDetail }) => {
              const gameMeta = resolveLockeGame(locke);
              const form = resolveForm(entry.form_id as string | undefined, entry);
              const title = (entry.nickname as string | null) || displayName;
              const isDead = entry.status === 'dead';
              const shiny = Boolean(entry.is_shiny);
              const moves = ((entry.moves as string[] | null) ?? []).filter(Boolean);
              const types = [form?.type1, form?.type2].filter((t): t is string => Boolean(t));
              const details = [
                entry.nature ? `Nat. ${String(entry.nature)}` : null,
                entry.ability ? `Hab. ${String(entry.ability)}` : null,
                entry.held_item ? `Obj. ${String(entry.held_item)}` : null,
              ].filter((d): d is string => Boolean(d));
              return (
                <li
                  key={key}
                  className="dex-specimen"
                  style={{ ['--specimen-color' as string]: typeSolidFor(types[0]) }}
                >
                  <div className="dex-specimen__inner">
                    <div className="dex-specimen__media">
                      <FormSprite
                        pokeapiId={form?.pokeapi_id ?? species.id}
                        alt={title}
                        set={gameMeta.spriteSet}
                        shiny={shiny}
                      />
                    </div>

                    <div className="dex-specimen__body">
                      <div className="dex-specimen__head">
                        <h3>{title}</h3>
                        {entry.level != null && <span className="pill pill--gold">Nv. {String(entry.level)}</span>}
                        {shiny && (
                          <span className="pill pill--gold">
                            <SparklesIcon size={12} />
                            <span>Variocolor</span>
                          </span>
                        )}
                        {isDead && <span className="pill" data-status="lost">Caído</span>}
                        {types.map((t) => <TypeBadge key={t} type={t} />)}
                      </div>

                      <div className="dex-specimen__meta">
                        <span className="pill">{String(locke.title ?? 'Locke')}</span>
                        {gameMeta.gameName && (
                          <span className="game-pill" style={{ ['--game-accent' as string]: gameMeta.accent }}>
                            <span className="game-pill__dot" />
                            <span>{gameMeta.gameName}</span>
                            {gameMeta.generation && <span>· Gen {gameMeta.generation}</span>}
                          </span>
                        )}
                        {stageLabel && <span className="muted small">Etapa: {stageLabel}</span>}
                      </div>

                      <p className="dex-specimen__facts muted small">
                        {details.length > 0 ? details.join(' · ') : 'Sin detalles adicionales'}
                      </p>

                      {moves.length > 0 && (
                        <ul className="dex-specimen__moves" aria-label="Movimientos">
                          {moves.map((mv, idx) => (
                            <li key={`${mv}-${idx}`} className="dex-specimen__move">{mv}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="dex-specimen__actions">
                      {hasFullDetail && (
                        <Link to={`/lockes/${locke.id}/pokemon/${entryId}`} className="btn btn--primary btn--sm">
                          <span>Ficha HOME</span>
                        </Link>
                      )}
                      <Link to={`/lockes/${locke.id}`} className="btn btn--secondary btn--sm">
                        <span>Ver locke</span>
                      </Link>
                      <Link to={`/hall/${locke.id}`} className="btn btn--ghost btn--sm">
                        <TrophyIcon size={14} />
                        <span>Hall</span>
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Formas de la especie */}
      <div className="section-head">
        <h2 className="section-title">Formas oficiales de la especie</h2>
      </div>

      {forms.length === 0 ? (
        <div className="pokedex-grid">
          <div
            className="dex-card"
            data-owned={specimens.length > 0 ? 'true' : undefined}
            style={{ alignItems: 'center', textAlign: 'center' }}
          >
            <div className="dex-card__head" style={{ width: '100%' }}>
              <span className="dex-card__num">#{String(species.id).padStart(4, '0')}</span>
              <span className="muted small">Base</span>
            </div>
            <div className="dex-card__sprite" style={{ width: '100%', height: 108 }}>
              <FormSprite pokeapiId={species.id} alt={displayName} />
            </div>
            <div>
              <h3 className="dex-card__name">{displayName}</h3>
              <p className="muted small">Sprite oficial</p>
            </div>
            {primaryFallbackTypes.length > 0 && (
              <div className="dex-card__types" style={{ justifyContent: 'center' }}>
                {primaryFallbackTypes.map((t) => <TypeBadge key={t} type={t} />)}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="pokedex-grid">
          {forms.map((f) => {
            const types = [f.type1, f.type2].filter((t): t is string => Boolean(t));
            return (
              <div key={f.id} className="dex-card" style={{ alignItems: 'center', textAlign: 'center' }}>
                <FormSprite pokeapiId={f.pokeapi_id ?? species.id} alt={f.name} />
                <div>
                  <h3>{f.form_key === 'base' ? 'Forma base' : f.name}</h3>
                  {f.pokeapi_id && <p className="muted small">PokéAPI #{f.pokeapi_id}</p>}
                </div>
                <div className="dex-card__types" style={{ justifyContent: 'center' }}>
                  {types.map((t) => <TypeBadge key={t} type={t} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {megas.length > 0 && (
        <>
          <div className="section-head">
            <h2 className="section-title">
              <SparklesIcon size={18} />
              <span>Megaevoluciones / Regresión Primigenia</span>
            </h2>
          </div>
          <div className="pokedex-grid">
            {megas.map((m) => {
              const bst =
                m.baseStats.hp +
                m.baseStats.atk +
                m.baseStats.def +
                m.baseStats.spa +
                m.baseStats.spd +
                m.baseStats.spe;
              return (
                <div key={m.id} className="dex-card" style={{ alignItems: 'center', textAlign: 'center' }}>
                  <FormSprite pokeapiId={m.pokeapiId || species.id} alt={m.name} />
                  <div>
                    <h3>{m.name}</h3>
                    <p className="muted small">Habilidad: {m.abilityEs}</p>
                    {(m.itemEs || m.requiredMoveEs) && (
                      <p className="muted small">Requiere: {m.itemEs || m.requiredMoveEs}</p>
                    )}
                  </div>
                  <div className="dex-card__types" style={{ justifyContent: 'center' }}>
                    {m.types.map((t) => <TypeBadge key={t} type={t} />)}
                  </div>
                  <p className="muted small" style={{ marginTop: 4 }}>
                    PS {m.baseStats.hp} · Atq {m.baseStats.atk} · Def {m.baseStats.def} · At.E {m.baseStats.spa} · Df.E {m.baseStats.spd} · Vel {m.baseStats.spe} (BST {bst})
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
