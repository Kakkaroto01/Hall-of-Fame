import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, saveRow, softDelete, type LocalRow } from '../db/local';
import { animatedUrl, spriteCandidates } from '../catalog/sprites';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { useIsMine } from '../domain/useOwner';
import { diffSnapshots, EVENT_LABEL, showValue } from '../domain/history';
import { stageOrderIndex } from '../domain/stages';
import { VISIBILITY_LABEL, type Visibility } from '../domain/locke';
import type { StatBlock } from '../import/types';
import { useSprite } from '../ui/useSprite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { TypeBadge } from '../ui/TypeBadge';
import { Medal } from '../ui/Medal';
import { darkTintFor, pastelFor, typeSolidFor } from '../ui/typeStyle';
import {
  CameraIcon,
  EditIcon,
  PlayIcon,
  RestoreIcon,
  SkullIcon,
  SparklesIcon,
  TrashIcon,
} from '../ui/Icons';

const STATS: { key: keyof StatBlock; label: string }[] = [
  { key: 'hp', label: 'PS' },
  { key: 'atk', label: 'Ataque' },
  { key: 'def', label: 'Defensa' },
  { key: 'spa', label: 'At. Esp.' },
  { key: 'spd', label: 'Def. Esp.' },
  { key: 'spe', label: 'Velocidad' },
];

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
  const { resolveForm, gameLabelOf, speciesNameOf } = useCatalogMaps();

  const [deathPrompt, setDeathPrompt] = useState(false);
  const [deathNote, setDeathNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setPlaying(0), 2800);
    return () => window.clearTimeout(t);
  }, [playing]);

  const data = useLiveQuery(async () => {
    const [entry, locke, versions, snapshots] = await Promise.all([
      db.pokemon_entry.get(entryId),
      db.locke.get(lockeId),
      db.entry_version.where('entry_id').equals(entryId).toArray(),
      db.stage_snapshot.where('locke_id').equals(lockeId).toArray(),
    ]);
    const sortedVersions = [...versions].sort((a, b) => a.seq - b.seq);
    const matchingSnaps = snapshots
      .filter(
        (s) =>
          (Array.isArray(s.entry_ids) && s.entry_ids.includes(entryId)) ||
          (Array.isArray(s.team) && s.team.some((m) => String(m.id) === entryId)),
      )
      .sort(
        (a, b) =>
          stageOrderIndex(a.label) - stageOrderIndex(b.label) ||
          String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
      );
    return { entry: entry ?? null, locke: locke ?? null, versions: sortedVersions, snapshots: matchingSnaps };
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

  const form = shownEntry ? resolveForm(shownEntry.form_id as string, shownEntry) : undefined;
  const meta = gameLabelOf(locke?.game_version_id as string | undefined);
  const pokeapiId = form?.pokeapi_id ?? 0;
  const shiny = Boolean(shownEntry?.is_shiny);

  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: meta.spriteSet, shiny }),
    [pokeapiId, meta.spriteSet, shiny],
  );
  const { url: staticSprite } = useSprite(candidates);
  const animSprite = useMemo(() => animatedUrl({ pokeapiId, shiny }), [pokeapiId, shiny]);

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

  const speciesName = speciesNameOf(form);
  const title = (shownEntry.nickname as string | null) || speciesName;
  const medals = medalsOf(entry.id);
  const visibility = (entry.visibility as Visibility) ?? 'private';
  const isDead = shownEntry.status === 'dead';
  const types = [form?.type1 ?? 'normal', form?.type2 ?? null].filter((t): t is string => Boolean(t));
  const primaryType = types[0] ?? 'normal';
  const stats = (shownEntry.stats as StatBlock | null) ?? null;
  const ivs = (shownEntry.ivs as StatBlock | null) ?? null;
  const evs = (shownEntry.evs as StatBlock | null) ?? null;
  const moves = ((shownEntry.moves as string[] | null) ?? []).filter(Boolean);
  const evTotal = evs ? STATS.reduce((acc, s) => acc + (Number(evs[s.key]) || 0), 0) : null;
  const shownSprite = playing && animSprite ? animSprite : staticSprite;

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

  const heroStyle = {
    ['--hero-tint' as string]: pastelFor(primaryType),
    ['--hero-dark' as string]: darkTintFor(primaryType),
    ['--type-solid' as string]: typeSolidFor(primaryType),
  };

  return (
    <section className="page page--wide" style={{ ['--type-solid' as string]: typeSolidFor(primaryType) }}>
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: title },
        ]}
      />

      {snapshots.length > 0 && (
        <div className="seg" role="tablist" aria-label="Etapa del Pokémon">
          <button
            type="button"
            role="tab"
            aria-selected={!activeSnapshot}
            onClick={() => setSearchParams({})}
          >
            Actual
          </button>
          {snapshots.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={activeSnapshot?.id === s.id}
              onClick={() => setSearchParams({ stage: s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {/* Cabecera estilo Pokémon HOME */}
      <div className="home-hero" data-dead={isDead} style={heroStyle}>
        <button
          type="button"
          className="home-stage"
          onClick={() => animSprite && setPlaying((n) => n + 1)}
          title={animSprite ? 'Pulsa para reproducir animación' : speciesName}
        >
          {shownSprite ? (
            <img key={playing} src={shownSprite} alt={speciesName} onError={() => setPlaying(0)} />
          ) : (
            <span className="muted small">Sin sprite</span>
          )}
        </button>

        <div className="home-hero__info">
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
          </div>

          <p className="muted">
            {speciesName}
            {form && form.form_key !== 'base' ? ` (${form.name})` : ''}
            {activeSnapshot
              ? ` · Etapa: ${activeSnapshot.label}`
              : shownEntry.stage_label
                ? ` · Etapa: ${String(shownEntry.stage_label)}`
                : ''}
          </p>

          <div className="actions">
            {types.map((t) => <TypeBadge key={t} type={t} />)}
            {animSprite && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setPlaying((n) => n + 1)}
              >
                <PlayIcon size={13} />
                <span>Animación</span>
              </button>
            )}
          </div>

          <div className="actions">
            <Link to={`/lockes/${lockeId}`} className="btn btn--secondary btn--sm">
              Volver al locke
            </Link>
            {mine !== false && (
              <>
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
              </>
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

      {/* Grid de datos estilo Pokémon HOME */}
      <div className="home-grid">
        <div className="panel">
          <h2>Perfil y combate</h2>
          <dl className="facts">
            <dt>Especie</dt><dd>{speciesName}</dd>
            <dt>Naturaleza</dt><dd>{shownEntry.nature ? String(shownEntry.nature) : '—'}</dd>
            <dt>Habilidad</dt><dd>{shownEntry.ability ? String(shownEntry.ability) : '—'}</dd>
            <dt>Objeto equipado</dt><dd>{shownEntry.held_item ? String(shownEntry.held_item) : 'Ninguno'}</dd>
            {Boolean(shownEntry.tera_type) && (<><dt>Teratipo</dt><dd>{String(shownEntry.tera_type)}</dd></>)}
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

        <div className="panel">
          <h2>Movimientos</h2>
          {moves.length === 0 ? (
            <p className="muted small">No hay movimientos registrados.</p>
          ) : (
            <ul className="home-moves">
              {moves.map((m, idx) => (
                <li key={`${m}-${idx}`} className="home-move">{m}</li>
              ))}
            </ul>
          )}

          <h2 style={{ marginTop: 8 }}>Reconocimientos ({medals.length})</h2>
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
      </div>

      {/* Estadísticas, IVs y EVs */}
      <div className="panel">
        <div className="section-head">
          <h2>Estadísticas, IV y EV</h2>
          {evTotal !== null && <span className="pill">Total EV: {evTotal}/510</span>}
        </div>
        {stats || ivs || evs ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Stat</th>
                  <th>Valor</th>
                  <th style={{ width: '40%' }}>Proporción</th>
                  <th style={{ textAlign: 'right' }}>IV</th>
                  <th style={{ textAlign: 'right' }}>EV</th>
                </tr>
              </thead>
              <tbody>
                {STATS.map(({ key, label }) => {
                  const val = stats?.[key];
                  const pct = typeof val === 'number' ? Math.min(100, Math.round((val / 300) * 100)) : 0;
                  return (
                    <tr key={key}>
                      <td><strong>{label}</strong></td>
                      <td>{val ?? '—'}</td>
                      <td>
                        <div className="home-stat-bar">
                          <div className="home-stat-bar__fill" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>{ivs?.[key] ?? '–'}</td>
                      <td style={{ textAlign: 'right' }}>{evs?.[key] ?? '–'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small">Esta ficha aún no incluye estadísticas detalladas.</p>
        )}
      </div>

      {/* Historial de etapas y evoluciones */}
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
    </section>
  );
}
