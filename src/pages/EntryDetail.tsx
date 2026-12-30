import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, saveRow, softDelete, type LocalRow } from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { MOVE_CATEGORY_LABEL, resolveMoveInfo } from '../catalog/moves';
import { detectMegaForEntry, findMegaById, getMegasForSpecies, recalculateMegaStats } from '../catalog/megas';
import { animatedUrl, spriteCandidates } from '../catalog/sprites';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { useIsMine } from '../domain/useOwner';
import { entryToShowdownPokepaste } from '../domain/pokepaste';
import { diffSnapshots, EVENT_LABEL, showValue } from '../domain/history';
import { stageOrderIndex } from '../domain/stages';
import { VISIBILITY_LABEL, type Visibility } from '../domain/locke';
import type { StatBlock } from '../import/types';
import { useSprite } from '../ui/useSprite';
import { StatHexagon } from '../ui/StatHexagon';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { TypeBadge } from '../ui/TypeBadge';
import { TypeIcon } from '../ui/TypeIcon';
import { Medal } from '../ui/Medal';
import { darkTintFor, pastelFor, TYPE_NAME_ES, typeSolidFor } from '../ui/typeStyle';
import {
  ArrowLeftIcon,
  CameraIcon,
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  EditIcon,
  FileIcon,
  PlayIcon,
  RestoreIcon,
  SkullIcon,
  SparklesIcon,
  TrashIcon,
} from '../ui/Icons';

const GENDER_LABEL: Record<string, string> = {
  M: '♂ Macho',
  F: '♀ Hembra',
  N: 'Sin sexo',
};

export function EntryDetail() {
  const { id: lockeId = '', entryId = '' } = useParams<{ id: string; entryId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const stageParam = searchParams.get('stage') ?? '';
  const navigate = useNavigate();
  const mine = useIsMine(lockeId);
  const { medalsOf } = useAwards(lockeId);
  const { names: esNames, resolveForm, resolveLockeGame, speciesNameOf } = useCatalogMaps();

  const [enNames, setEnNames] = useState<NameTables | null>(null);
  const [deathPrompt, setDeathPrompt] = useState(false);
  const [deathNote, setDeathNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(0);
  const [showPokepaste, setShowPokepaste] = useState(false);
  const [copiedPaste, setCopiedPaste] = useState(false);
  const [activeMegaId, setActiveMegaId] = useState<string | null>(null);
  const [compareStageId, setCompareStageId] = useState<string>('');

  useEffect(() => {
    let alive = true;
    loadNames('en').then((t) => {
      if (alive) setEnNames(t);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setPlaying(0), 3200);
    return () => window.clearTimeout(t);
  }, [playing]);

  const data = useLiveQuery(async () => {
    const [entry, locke, siblings, versions, snapshots] = await Promise.all([
      db.pokemon_entry.get(entryId),
      db.locke.get(lockeId),
      db.pokemon_entry.where('locke_id').equals(lockeId).filter((e) => !e.deleted_at).toArray(),
      db.entry_version.where('entry_id').equals(entryId).toArray(),
      db.stage_snapshot.where('locke_id').equals(lockeId).toArray(),
    ]);
    const sortedVersions = [...versions].sort((a, b) => a.seq - b.seq);
    const allSortedSnaps = [...snapshots].sort(
      (a, b) =>
        stageOrderIndex(a.label) - stageOrderIndex(b.label) ||
        String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
    );
    const matchingSnaps = allSortedSnaps.filter(
      (s) =>
        (Array.isArray(s.entry_ids) && s.entry_ids.includes(entryId)) ||
        (Array.isArray(s.team) && s.team.some((m) => String(m.id) === entryId)),
    );
    return {
      entry: entry ?? null,
      locke: locke ?? null,
      siblings,
      versions: sortedVersions,
      snapshots: matchingSnaps,
    };
  }, [entryId, lockeId]);

  const entry = data?.entry ?? null;
  const locke = data?.locke ?? null;
  const versions = data?.versions ?? [];
  const snapshots = data?.snapshots ?? [];

  const activeSnapshot = stageParam ? snapshots.find((s) => s.id === stageParam) ?? null : null;
  const stageMon: LocalRow | null =
    activeSnapshot?.team?.find((m) => String(m.id) === entryId) ?? null;
  const shownEntry: LocalRow | null = entry
    ? stageMon
      ? { ...entry, ...stageMon }
      : entry
    : null;

  const compareSnapshot = compareStageId
    ? compareStageId === '__current__'
      ? null
      : snapshots.find((s) => s.id === compareStageId) ?? null
    : null;
  const compareActive = Boolean(compareStageId);
  const compareRaw: LocalRow | null = useMemo(() => {
    if (!entry || !compareActive) return null;
    if (compareStageId === '__current__') return entry;
    const m = compareSnapshot?.team?.find((row) => String(row.id) === entryId) ?? null;
    return m ? { ...entry, ...m } : null;
  }, [entry, compareActive, compareStageId, compareSnapshot, entryId]);
  const compareForm = compareRaw ? resolveForm(compareRaw.form_id as string, compareRaw) : undefined;
  const compareLabel = compareStageId === '__current__' ? 'Actual' : (compareSnapshot?.label ?? '');
  const activeStageLabel = activeSnapshot?.label ?? 'Actual';

  const siblingIds = useMemo(() => {
    if (activeSnapshot?.team && activeSnapshot.team.length > 0) {
      return activeSnapshot.team.map((m) => String(m.id)).filter(Boolean);
    }
    if (activeSnapshot && Array.isArray(activeSnapshot.entry_ids) && activeSnapshot.entry_ids.length > 0) {
      return activeSnapshot.entry_ids;
    }
    return (data?.siblings ?? []).map((e) => e.id);
  }, [activeSnapshot, data?.siblings]);

  const sibIdx = siblingIds.indexOf(entryId);
  const prevSiblingId = sibIdx > 0 ? siblingIds[sibIdx - 1] : null;
  const nextSiblingId = sibIdx >= 0 && sibIdx < siblingIds.length - 1 ? siblingIds[sibIdx + 1] : null;

  const form = shownEntry ? resolveForm(shownEntry.form_id as string, shownEntry) : undefined;
  const meta = resolveLockeGame(locke);
  const speciesId = form?.species_id ?? 0;
  const availableMegas = useMemo(() => getMegasForSpecies(speciesId), [speciesId]);
  const detectedMega = useMemo(
    () =>
      detectMegaForEntry(
        speciesId,
        shownEntry?.held_item as string | null | undefined,
        Array.isArray(shownEntry?.moves) ? (shownEntry.moves as string[]) : null,
      ),
    [speciesId, shownEntry?.held_item, shownEntry?.moves],
  );

  useEffect(() => {
    setActiveMegaId(detectedMega?.id ?? null);
  }, [entryId, stageParam, detectedMega?.id]);

  const activeMega = useMemo(
    () => (activeMegaId ? findMegaById(activeMegaId) : null),
    [activeMegaId],
  );

  const pokeapiId = activeMega ? activeMega.pokeapiId : (form?.pokeapi_id ?? 0);
  const shiny = Boolean(shownEntry?.is_shiny);

  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: meta.spriteSet, shiny }),
    [pokeapiId, meta.spriteSet, shiny],
  );
  const { url: staticSprite, onError: onStaticError } = useSprite(candidates);
  const animSprite = useMemo(
    () => animatedUrl({ pokeapiId, set: meta.spriteSet, generation: meta.generation, shiny }),
    [pokeapiId, meta.spriteSet, meta.generation, shiny],
  );

  const speciesName = speciesNameOf(form);

  const resolvedMoves = useMemo(() => {
    const raw = Array.isArray(shownEntry?.moves) ? (shownEntry.moves as string[]).filter(Boolean) : [];
    return raw.map((m) => ({
      display: m,
      info: resolveMoveInfo(m, esNames, enNames),
    }));
  }, [shownEntry?.moves, esNames, enNames]);

  const pokepasteText = useMemo(() => {
    if (!shownEntry) return '';
    return entryToShowdownPokepaste({
      entry: shownEntry,
      speciesId: form?.species_id ?? null,
      formName: form && form.form_key !== 'base' ? form.name : null,
      esNames,
      enNames,
    });
  }, [shownEntry, form, esNames, enNames]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando ficha…</p>
      </section>
    );
  }

  if (!entry || !shownEntry) {
    return (
      <section className="page">
        <EmptyState
          title="Ficha no encontrada"
          description="Este Pokémon no existe o fue enviado a la papelera."
          action={<Link to={`/lockes/${lockeId}`} className="btn btn--primary">Volver al locke</Link>}
        />
      </section>
    );
  }

  const title = (shownEntry.nickname as string | null) || (activeMega ? activeMega.name : speciesName);
  const medals = medalsOf(entry.id);
  const visibility = (entry.visibility as Visibility) ?? 'private';
  const isDead = shownEntry.status === 'dead';
  const types = activeMega
    ? activeMega.types
    : [form?.type1 ?? 'normal', form?.type2 ?? null].filter((t): t is string => Boolean(t));
  const primaryType = types[0] ?? 'normal';
  const secondaryType = types[1] ?? primaryType;
  const baseStatsActual = (shownEntry.stats as StatBlock | null) ?? null;
  const ivs = (shownEntry.ivs as StatBlock | null) ?? null;
  const evs = (shownEntry.evs as StatBlock | null) ?? null;
  const stats = activeMega
    ? recalculateMegaStats({
        level: typeof shownEntry.level === 'number' ? shownEntry.level : null,
        nature: shownEntry.nature ? String(shownEntry.nature) : null,
        ivs,
        evs,
        megaBaseStats: activeMega.baseStats,
        baseStatsActual,
      })
    : baseStatsActual;
  const baseAbilityText = shownEntry.ability ? String(shownEntry.ability) : null;
  const shownAbilityText = activeMega ? activeMega.abilityEs : baseAbilityText;
  const shownSprite = playing && animSprite ? animSprite : staticSprite;
  const dexNum = form?.species_id ? `#${String(form.species_id).padStart(4, '0')}` : null;

  const markDead = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveRow('pokemon_entry', entry.id, {
        status: 'dead',
        death_note: deathNote.trim() || null,
      });
      setDeathPrompt(false);
    } finally {
      setBusy(false);
    }
  };

  const revive = async () => {
    setBusy(true);
    try {
      await saveRow('pokemon_entry', entry.id, {
        status: 'alive',
        death_note: null,
      });
    } finally {
      setBusy(false);
    }
  };

  const moveToTrash = async () => {
    if (!confirm('¿Mover esta ficha a la papelera?')) return;
    setBusy(true);
    try {
      await softDelete('pokemon_entry', entry.id);
      navigate(`/lockes/${lockeId}`);
    } finally {
      setBusy(false);
    }
  };

  const copyPokepaste = async () => {
    try {
      await navigator.clipboard.writeText(pokepasteText);
      setCopiedPaste(true);
      window.setTimeout(() => setCopiedPaste(false), 2000);
    } catch {
      setShowPokepaste(true);
    }
  };

  const downloadPokepaste = () => {
    const blob = new Blob([pokepasteText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9_-]+/gi, '_')}_showdown.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const siblingHref = (sid: string) =>
    activeSnapshot
      ? `/lockes/${lockeId}/pokemon/${sid}?stage=${encodeURIComponent(activeSnapshot.id)}`
      : `/lockes/${lockeId}/pokemon/${sid}`;

  const heroStyle = {
    ['--hero-tint' as string]: pastelFor(primaryType),
    ['--hero-dark' as string]: darkTintFor(primaryType),
    ['--bg-pastel-1' as string]: pastelFor(primaryType),
    ['--bg-pastel-2' as string]: pastelFor(secondaryType),
    ['--bg-dark-1' as string]: darkTintFor(primaryType),
    ['--bg-dark-2' as string]: darkTintFor(secondaryType),
    ['--type-solid' as string]: typeSolidFor(primaryType),
  };

  return (
    <section className="page page--wide home-detail-surface" style={heroStyle}>
      <div className="section-head">
        <Breadcrumbs
          items={[
            { label: 'Mis lockes', to: '/lockes' },
            { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
            { label: title },
          ]}
        />
        {(prevSiblingId || nextSiblingId) && (
          <div className="actions">
            {prevSiblingId && (
              <Link to={siblingHref(prevSiblingId)} className="btn btn--secondary btn--sm">
                <ArrowLeftIcon size={14} />
                <span>Anterior</span>
              </Link>
            )}
            {nextSiblingId && (
              <Link to={siblingHref(nextSiblingId)} className="btn btn--secondary btn--sm">
                <span>Siguiente</span>
                <ChevronRightIcon size={14} />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Barra superior estilo Pokémon HOME */}
      <div className="home-topbar" style={heroStyle}>
        <div className="actions">
          <h1>{title}</h1>
          {shownEntry.level != null && <span className="pill pill--gold">Nv. {String(shownEntry.level)}</span>}
          {Boolean(shownEntry.gender) && (
            <span className="pill">{GENDER_LABEL[String(shownEntry.gender)] ?? String(shownEntry.gender)}</span>
          )}
          {shiny && (
            <span className="pill pill--gold">
              <SparklesIcon size={13} />
              <span>Variocolor</span>
            </span>
          )}
          {isDead && <span className="pill" data-status="lost">Caído</span>}
          {meta.gameName && (
            <span className="game-pill" style={{ ['--game-accent' as string]: meta.accent }}>
              <span className="game-pill__dot" />
              <span>{meta.gameName}</span>
            </span>
          )}
        </div>

        <div className="actions">
          <Link to={`/lockes/${lockeId}`} className="btn btn--secondary btn--sm">
            Volver al locke
          </Link>
          <button
            type="button"
            className={showPokepaste ? 'btn btn--gold btn--sm' : 'btn btn--secondary btn--sm'}
            onClick={() => setShowPokepaste((v) => !v)}
          >
            <FileIcon size={14} />
            <span>Pokepaste (Showdown)</span>
          </button>
        </div>
      </div>

      {snapshots.length > 0 && (
        <div className="stage-bar-row">
          <div className="seg stage-scroll" role="tablist" aria-label="Etapa del Pokémon">
            <button
              type="button"
              role="tab"
              aria-selected={!activeSnapshot}
              onClick={() => {
                setSearchParams({});
                if (compareStageId === '__current__') setCompareStageId('');
              }}
            >
              Actual
            </button>
            {snapshots.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={activeSnapshot?.id === s.id}
                onClick={() => {
                  setSearchParams({ stage: s.id });
                  if (compareStageId === s.id) setCompareStageId('');
                }}
              >
                {s.label}
              </button>
            ))}
          </div>

          <label className="compare-picker">
            <span className="compare-picker__label">Comparar con</span>
            <select
              value={compareStageId}
              aria-label="Comparar con otra etapa"
              onChange={(e) => setCompareStageId(e.target.value)}
            >
              <option value="">Sin comparación</option>
              {activeSnapshot && <option value="__current__">Actual</option>}
              {snapshots
                .filter((s) => s.id !== activeSnapshot?.id)
                .map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
            </select>
          </label>
        </div>
      )}

      {compareActive && compareRaw && (
        <div className="panel compare-panel">
          <div className="section-head">
            <div>
              <h2>Comparativa: {compareLabel} → {activeStageLabel}</h2>
              <p className="muted small">
                El hexágono superpone ambas etapas para ver cómo evolucionó {title}.
              </p>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCompareStageId('')}>
              Quitar comparación
            </button>
          </div>
          <div className="compare-grid">
            <div className="compare-item">
              <span className="compare-item__label">Nivel</span>
              <strong className="compare-item__val num">
                {compareRaw.level != null ? `Nv. ${String(compareRaw.level)}` : '—'} → {shownEntry.level != null ? `Nv. ${String(shownEntry.level)}` : '—'}
                {typeof compareRaw.level === 'number' && typeof shownEntry.level === 'number' && shownEntry.level !== compareRaw.level && (
                  <span className={shownEntry.level > compareRaw.level ? 'delta-up' : 'delta-down'}>
                    {' '}({shownEntry.level > compareRaw.level ? `+${shownEntry.level - compareRaw.level}` : shownEntry.level - compareRaw.level})
                  </span>
                )}
              </strong>
            </div>
            <div className="compare-item">
              <span className="compare-item__label">Especie / Forma</span>
              <strong className="compare-item__val">
                {speciesNameOf(compareForm)} → {speciesName}
              </strong>
            </div>
            <div className="compare-item">
              <span className="compare-item__label">Objeto</span>
              <strong className="compare-item__val">
                {String(compareRaw.held_item || 'Ninguno')} → {String(shownEntry.held_item || 'Ninguno')}
              </strong>
            </div>
            <div className="compare-item">
              <span className="compare-item__label">Habilidad</span>
              <strong className="compare-item__val">
                {String(compareRaw.ability || '—')} → {String(shownEntry.ability || '—')}
              </strong>
            </div>
          </div>
          {(() => {
            const oldMoves = new Set(((compareRaw.moves as string[] | null) ?? []).filter(Boolean));
            const newMoves = new Set(((shownEntry.moves as string[] | null) ?? []).filter(Boolean));
            const added = Array.from(newMoves).filter((m) => !oldMoves.has(m));
            const removed = Array.from(oldMoves).filter((m) => !newMoves.has(m));
            if (added.length === 0 && removed.length === 0) return null;
            return (
              <div className="actions" style={{ gap: 6 }}>
                <span className="small muted" style={{ fontWeight: 700 }}>Movimientos:</span>
                {added.map((m) => (
                  <span key={`add-${m}`} className="chip chip--added">+ {m}</span>
                ))}
                {removed.map((m) => (
                  <span key={`rem-${m}`} className="chip chip--removed">− {m}</span>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {availableMegas.length > 0 && (
        <div className="actions" style={{ alignItems: 'center' }}>
          <div className="seg" role="tablist" aria-label="Forma Mega">
            <button
              type="button"
              role="tab"
              aria-selected={!activeMega}
              onClick={() => setActiveMegaId(null)}
            >
              Forma Base
            </button>
            {availableMegas.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={activeMega?.id === m.id}
                onClick={() => setActiveMegaId(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          {detectedMega && (
            <span className="pill pill--gold">
              <SparklesIcon size={12} />
              <span>{detectedMega.itemEs || detectedMega.requiredMoveEs} equipada</span>
            </span>
          )}
        </div>
      )}

      {showPokepaste && (
        <div className="panel panel--gold pokepaste-box">
          <div className="section-head">
            <div>
              <h2>Exportación Pokémon Showdown / Pokepaste</h2>
              <p className="muted small">
                Formato estándar en inglés listo para pegar en Showdown, Pokepaste o calculadoras de daño.
              </p>
            </div>
            <div className="actions">
              <button type="button" className="btn btn--primary btn--sm" onClick={() => void copyPokepaste()}>
                <CheckIcon size={14} />
                <span>{copiedPaste ? '¡Copiado!' : 'Copiar Pokepaste'}</span>
              </button>
              <button type="button" className="btn btn--secondary btn--sm" onClick={downloadPokepaste}>
                <DownloadIcon size={14} />
                <span>Descargar .txt</span>
              </button>
            </div>
          </div>
          <pre className="pokepaste-box__pre">{pokepasteText}</pre>
        </div>
      )}

      {/* Tablero principal de 3 zonas estilo Pokémon HOME */}
      <div className="home-board" style={heroStyle} data-dead={isDead}>
        {/* ZONA IZQUIERDA: Hexágono Stats / IVs / EVs + Naturaleza/Habilidad/Objeto */}
        <div className="home-board__col">
          <StatHexagon
            stats={stats}
            ivs={ivs}
            evs={evs}
            nature={shownEntry.nature ? String(shownEntry.nature) : null}
            compareStats={compareRaw ? ((compareRaw.stats as StatBlock | null) ?? null) : null}
            compareIvs={compareRaw ? ((compareRaw.ivs as StatBlock | null) ?? null) : null}
            compareEvs={compareRaw ? ((compareRaw.evs as StatBlock | null) ?? null) : null}
            activeLabel={activeStageLabel}
            compareLabel={compareLabel}
          />

          <div className="panel">
            <dl className="facts">
              <dt>Naturaleza</dt><dd>{shownEntry.nature ? String(shownEntry.nature) : '—'}</dd>
              <dt>Habilidad</dt>
              <dd>
                {shownAbilityText ?? '—'}
                {activeMega && baseAbilityText && baseAbilityText !== activeMega.abilityEs && (
                  <span className="muted small"> (Base: {baseAbilityText})</span>
                )}
              </dd>
              <dt>Objeto equipado</dt><dd>{shownEntry.held_item ? String(shownEntry.held_item) : 'Ninguno'}</dd>
              {Boolean(shownEntry.tera_type) && (<><dt>Teratipo</dt><dd>{String(shownEntry.tera_type)}</dd></>)}
            </dl>
          </div>
        </div>

        {/* ZONA CENTRAL: Especie + 4 Ataques con su tipo elemental + Notas de origen */}
        <div className="home-board__col">
          <div className="home-species-bar">
            <div className="actions">
              {dexNum && <span className="home-species-bar__num">{dexNum}</span>}
              <strong>{activeMega ? activeMega.name : speciesName}</strong>
              {!activeMega && form && form.form_key !== 'base' && <span className="small muted">({form.name})</span>}
              {activeMega && <span className="pill pill--gold">{activeMega.label}</span>}
            </div>
            <div className="actions">
              {types.map((t) => <TypeBadge key={t} type={t} />)}
            </div>
          </div>

          <div className="panel">
            <h2>Movimientos</h2>
            {resolvedMoves.length === 0 ? (
              <p className="muted small">No hay movimientos registrados.</p>
            ) : (
              <ul className="home-moves-list">
                {resolvedMoves.map(({ display, info }, idx) => {
                  const mType = info.type ?? 'normal';
                  const mSolid = typeSolidFor(mType);
                  const mTypeEs = info.type ? (TYPE_NAME_ES[info.type] ?? info.type) : '—';
                  const catLabel = info.category ? MOVE_CATEGORY_LABEL[info.category] : null;
                  return (
                    <li
                      key={`${display}-${idx}`}
                      className="home-move-row"
                      style={{ ['--move-color' as string]: mSolid }}
                    >
                      <div className="home-move-row__meta">
                        <span className="home-move-row__type" title={mTypeEs}>
                          <TypeIcon type={mType} size={13} framed={false} />
                          <span>{mTypeEs}</span>
                        </span>
                        {catLabel && <span className="home-move-row__cat">{catLabel}</span>}
                      </div>
                      <span className="home-move-row__name">{display}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="panel">
            <h2>Datos de aventura</h2>
            <dl className="facts">
              <dt>Locke</dt><dd>{String(locke?.title ?? '—')}</dd>
              <dt>Etapa</dt>
              <dd>
                {activeSnapshot?.label ??
                  (shownEntry.stage_label ? String(shownEntry.stage_label) : 'Actual')}
              </dd>
              <dt>Estado</dt><dd>{isDead ? 'Caído en combate' : 'Activo'}</dd>
              {isDead && Boolean(entry.death_note) && (<><dt>Nota de caída</dt><dd>{String(entry.death_note)}</dd></>)}
              <dt>Visibilidad</dt><dd>{VISIBILITY_LABEL[visibility] ?? visibility}</dd>
              <dt>Origen</dt>
              <dd>
                {entry.source === 'launcher'
                  ? 'LockeLauncher'
                  : entry.source === 'import'
                    ? 'Importado'
                    : 'Manual'}
              </dd>
            </dl>
          </div>
        </div>

        {/* ZONA DERECHA: Modelo / Sprite del Pokémon + acciones */}
        <div className="home-board__col home-board__visual">
          <div className="home-visual-card" style={heroStyle}>
            <button
              type="button"
              className="home-stage home-stage--tall"
              onClick={() => animSprite && setPlaying((n) => n + 1)}
              title={animSprite ? 'Pulsa para reproducir animación' : speciesName}
            >
              {shownSprite ? (
                <img
                  key={`${playing}-${shownSprite}`}
                  src={shownSprite}
                  alt={speciesName}
                  onError={() => {
                    if (playing && animSprite) setPlaying(0);
                    else onStaticError();
                  }}
                />
              ) : (
                <span className="muted small">Sin sprite</span>
              )}
            </button>

            <div className="actions" style={{ justifyContent: 'center' }}>
              {animSprite && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setPlaying((n) => n + 1)}
                >
                  <PlayIcon size={13} />
                  <span>{playing ? 'Animando…' : 'Ver animado'}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => void copyPokepaste()}
              >
                <FileIcon size={13} />
                <span>{copiedPaste ? '¡Copiado!' : 'Copiar Pokepaste'}</span>
              </button>
            </div>

            {mine !== false && (
              <div className="actions" style={{ justifyContent: 'center' }}>
                <Link to={`/lockes/${lockeId}/pokemon/${entryId}/editar`} className="btn btn--primary btn--sm">
                  <EditIcon size={14} />
                  <span>Editar</span>
                </Link>
                <Link to={`/lockes/${lockeId}/pokemon/${entryId}/evidencias`} className="btn btn--secondary btn--sm">
                  <CameraIcon size={14} />
                  <span>Evidencias</span>
                </Link>
                {!isDead ? (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => {
                      setDeathNote(String(entry.death_note ?? ''));
                      setDeathPrompt((v) => !v);
                    }}
                  >
                    <SkullIcon size={14} />
                    <span>Marcar caído</span>
                  </button>
                ) : (
                  <button type="button" className="btn btn--secondary btn--sm" disabled={busy} onClick={() => void revive()}>
                    <RestoreIcon size={14} />
                    <span>Marcar vivo</span>
                  </button>
                )}
                <button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={() => void moveToTrash()}>
                  <TrashIcon size={14} />
                  <span>Papelera</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {deathPrompt && (
        <form onSubmit={markDead} className="panel form">
          <h3>Registrar caída en combate</h3>
          <label>
            ¿Cómo cayó? (opcional)
            <input
              placeholder="Ej. Crítico de Rayo Hielo frente a Plubio"
              value={deathNote}
              onChange={(e) => setDeathNote(e.target.value)}
            />
          </label>
          <div className="actions">
            <button type="submit" className="btn btn--danger btn--sm" disabled={busy}>Confirmar caída</button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDeathPrompt(false)}>Cancelar</button>
          </div>
        </form>
      )}

      {/* Reconocimientos e historial */}
      <div className="home-grid">
        <div className="panel">
          <h2>Reconocimientos ({medals.length})</h2>
          {medals.length === 0 ? (
            <p className="muted small">Sin medallas otorgadas todavía.</p>
          ) : (
            <ul className="list">
              {medals.map((m, i) => (
                <li key={`${m.key}-${i}`} className="actions" style={{ gap: 10 }}>
                  <Medal medalKey={m.key} label={m.label} size={22} />
                  <div>
                    <strong className="small">{m.label ?? m.key}</strong>
                    {m.note && <p className="muted small">{m.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel">
          <h2>Historial de etapas y evoluciones</h2>
          {versions.length === 0 ? (
            <p className="muted small">
              Los cambios de etapa, nivel o evolución enviados desde LockeLauncher o editados aquí aparecerán en esta línea temporal.
            </p>
          ) : (
            <ol className="timeline">
              {versions.map((v, idx) => {
                const prev = idx > 0 ? versions[idx - 1].snapshot : null;
                const changes = diffSnapshots(prev, v.snapshot);
                const stage = typeof v.snapshot?.stage_label === 'string' ? v.snapshot.stage_label : null;
                return (
                  <li key={v.id} className="timeline__item">
                    <div className="actions" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                      <div className="actions">
                        <strong>{EVENT_LABEL[v.event] ?? v.event}</strong>
                        {stage && <span className="pill">{stage}</span>}
                      </div>
                      <span className="muted small">
                        {new Date(v.created_at).toLocaleString('es-ES')}
                      </span>
                    </div>
                    {changes.length === 0 ? (
                      <p className="muted small">Registro inicial #{v.seq}</p>
                    ) : (
                      <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
                        {changes.map((c) => (
                          <li key={c.field}>
                            <strong>{c.label}:</strong> {showValue(c.from)} → {showValue(c.to)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
