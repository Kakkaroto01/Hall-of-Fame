import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { addTeamMember, db, removeTeamMember, saveRow, softDelete, type LocalRow } from '../db/local';
import { canAddToTeam, TEAM_MAX } from '../domain/awards';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { stageOrderIndex } from '../domain/stages';
import { downloadSaveBlob } from '../lib/saveBlob';
import { deleteStageSnapshot, renameStageSnapshot } from '../sync/engine';
import {
  RESULT_OPTIONS,
  resultPatch,
  STATUS_LABEL,
  VISIBILITY_LABEL,
  type LockeResult,
  type LockeStatus,
  type Visibility,
} from '../domain/locke';
import { PokemonCard } from '../ui/PokemonCard';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import {
  CameraIcon,
  CrownIcon,
  DownloadIcon,
  EditIcon,
  FileIcon,
  LayersIcon,
  PlusIcon,
  ShieldIcon,
  SwordsIcon,
  TrashIcon,
  TrophyIcon,
  UploadIcon,
} from '../ui/Icons';

export function LockeDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const navigate = useNavigate();
  const { resolveLockeGame, games, versions, groupsById, cardForEntry } = useCatalogMaps();
  const { medalsOf, members: teamMembers } = useAwards(id);

  const [selectedView, setSelectedView] = useState<string>('');
  const [teamError, setTeamError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [downloadingSave, setDownloadingSave] = useState(false);
  const [busyEntry, setBusyEntry] = useState<string | null>(null);
  const [editingGame, setEditingGame] = useState(false);
  const [draftVersionId, setDraftVersionId] = useState('');
  const [draftCustomGame, setDraftCustomGame] = useState('');
  const [draftGeneration, setDraftGeneration] = useState<string>('');
  const [savingGame, setSavingGame] = useState(false);
  const [busyStage, setBusyStage] = useState(false);

  const data = useLiveQuery(async () => {
    const [locke, entries, snapshots, files] = await Promise.all([
      db.locke.get(id),
      db.pokemon_entry.where('locke_id').equals(id).filter((e) => !e.deleted_at).toArray(),
      db.stage_snapshot.where('locke_id').equals(id).toArray(),
      db.file_asset.filter((f) => f.locke_id === id && !f.deleted_at).toArray(),
    ]);
    const sortedSnapshots = [...snapshots].sort(
      (a, b) =>
        stageOrderIndex(a.label) - stageOrderIndex(b.label) ||
        String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')),
    );
    return { locke: locke ?? null, entries, snapshots: sortedSnapshots, files };
  }, [id]);

  const locke = data?.locke ?? null;
  const entries = data?.entries ?? [];
  const snapshots = data?.snapshots ?? [];
  const files = data?.files ?? [];
  const teamIds = useMemo(() => new Set(teamMembers.map((m) => m.entry_id)), [teamMembers]);

  // Etapas disponibles en orden cronológico (gimnasios / Dominantes / Kahunas / combates)
  const stageOptions = useMemo(() => {
    if (snapshots.length > 0) {
      return snapshots.map((s) => {
        const matchedFile =
          (s.file_id ? files.find((f) => f.id === s.file_id) : undefined) ??
          files.find((f) => String(f.description ?? '') === `Etapa: ${s.label}`);
        return {
          key: `snap:${s.id}`,
          snapshotId: s.id,
          label: s.label,
          subtitle: s.created_at ? new Date(s.created_at).toLocaleString('es-ES') : 'Etapa registrada',
          fileId: matchedFile?.id ?? s.file_id ?? null,
          fileOwnerId: (matchedFile?.owner_id as string | undefined) ?? s.owner_id ?? null,
          fileName: (matchedFile?.original_name as string | undefined) ?? s.file_name ?? `${s.label}.sav`,
          rows:
            Array.isArray(s.team) && s.team.length > 0
              ? s.team
              : (Array.isArray(s.entry_ids) ? s.entry_ids : [])
                  .map((eid) => entries.find((e) => e.id === eid))
                  .filter((x): x is LocalRow => Boolean(x)),
        };
      });
    }
    const labels = Array.from(
      new Set(entries.map((e) => e.stage_label as string | undefined).filter((x): x is string => Boolean(x))),
    ).sort((a, b) => stageOrderIndex(a) - stageOrderIndex(b));
    return labels.map((lbl) => {
      const matchedFile = files.find((f) => String(f.description ?? '') === `Etapa: ${lbl}`);
      return {
        key: `stage:${lbl}`,
        snapshotId: null as string | null,
        label: lbl,
        subtitle: 'Etapa registrada',
        fileId: matchedFile?.id ?? null,
        fileOwnerId: (matchedFile?.owner_id as string | undefined) ?? null,
        fileName: (matchedFile?.original_name as string | undefined) ?? `${lbl}.sav`,
        rows: entries.filter((e) => e.stage_label === lbl),
      };
    });
  }, [snapshots, entries, files]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando aventura…</p>
      </section>
    );
  }

  if (!locke) {
    return (
      <section className="page">
        <EmptyState
          icon={<SwordsIcon size={24} />}
          title="No encontramos este locke"
          description="Puede haberse movido a la papelera o pertenecer a otra cuenta."
          action={<Link to="/lockes" className="btn btn--primary">Volver a mis lockes</Link>}
        />
      </section>
    );
  }

  const isMine = locke.owner_id === me || (!locke.owner_id && Boolean(me));
  const meta = resolveLockeGame(locke);
  const gameDisplay = meta.gameName ?? null;
  const status = (locke.status as LockeStatus) ?? 'in_progress';
  const visibility = (locke.visibility as Visibility) ?? 'private';
  const resultLabel = RESULT_OPTIONS.find((r) => r.result === locke.result)?.label ?? (locke.result as string | null);

  const groupedVersions = games
    .slice()
    .sort((a, b) => (groupsById.get(a.group_id ?? '')?.sort_order ?? 999) - (groupsById.get(b.group_id ?? '')?.sort_order ?? 999))
    .map((g) => ({
      game: g,
      versions: versions.filter((v) => v.game_id === g.id).sort((a, b) => a.sort_order - b.sort_order),
    }))
    .filter((item) => item.versions.length > 0);

  const openGameEditor = () => {
    setDraftVersionId(String(locke.game_version_id ?? ''));
    setDraftCustomGame(String(locke.pokelocke_game ?? ''));
    setDraftGeneration(typeof locke.game_generation === 'number' ? String(locke.game_generation) : '');
    setEditingGame((v) => !v);
  };

  const saveGameMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGame(true);
    try {
      const genNum = draftGeneration ? Number(draftGeneration) : null;
      await saveRow('locke', id, {
        game_version_id: draftVersionId || null,
        pokelocke_game: draftCustomGame.trim() || null,
        game_generation: genNum && genNum >= 1 && genNum <= 9 ? genNum : null,
      });
      setEditingGame(false);
    } finally {
      setSavingGame(false);
    }
  };

  // Por defecto mostramos la etapa cronológicamente más avanzada
  const defaultView =
    stageOptions[stageOptions.length - 1]?.key ?? (teamMembers.length > 0 ? 'league' : 'all');
  const activeView =
    selectedView &&
    (selectedView === 'all' ||
      selectedView === 'league' ||
      stageOptions.some((s) => s.key === selectedView))
      ? selectedView
      : defaultView;

  const activeStage = stageOptions.find((s) => s.key === activeView) ?? null;
  const displayedRows: LocalRow[] =
    activeView === 'league'
      ? entries.filter((e) => teamIds.has(e.id))
      : activeStage
        ? activeStage.rows
        : entries;

  const handleDownloadStageSave = async () => {
    if (!activeStage?.fileId) return;
    const owner = activeStage.fileOwnerId ?? (locke.owner_id as string | undefined) ?? me;
    if (!owner) return;
    setSaveError(null);
    setDownloadingSave(true);
    try {
      await downloadSaveBlob(owner, activeStage.fileId, activeStage.fileName);
    } catch (err: unknown) {
      setSaveError(String((err as { message?: string })?.message ?? err));
    } finally {
      setDownloadingSave(false);
    }
  };

  const handleRenameStage = async () => {
    if (!activeStage?.snapshotId) return;
    const next = window.prompt('Nuevo nombre para esta etapa:', activeStage.label);
    if (!next || !next.trim() || next.trim() === activeStage.label) return;
    setSaveError(null);
    setBusyStage(true);
    try {
      await renameStageSnapshot(activeStage.snapshotId, next.trim());
    } catch (err: unknown) {
      setSaveError(String((err as { message?: string })?.message ?? err));
    } finally {
      setBusyStage(false);
    }
  };

  const handleDeleteStage = async () => {
    if (!activeStage?.snapshotId) return;
    if (!confirm(`¿Eliminar la etapa «${activeStage.label}»?\nLos Pokémon de tu locke no se borrarán, solo este registro de etapa.`)) {
      return;
    }
    setSaveError(null);
    setBusyStage(true);
    try {
      await deleteStageSnapshot(activeStage.snapshotId);
      setSelectedView('');
    } catch (err: unknown) {
      setSaveError(String((err as { message?: string })?.message ?? err));
    } finally {
      setBusyStage(false);
    }
  };

  const toggleTeam = async (entryId: string) => {
    setTeamError(null);
    setBusyEntry(entryId);
    try {
      if (teamIds.has(entryId)) {
        await removeTeamMember(id, entryId);
      } else {
        const check = canAddToTeam(teamMembers, id, entryId);
        if (!check.ok) {
          setTeamError(check.reason ?? 'No se pudo añadir al equipo de la Liga.');
          return;
        }
        await addTeamMember(id, entryId);
      }
    } finally {
      setBusyEntry(null);
    }
  };

  const finish = async (result: LockeResult) => {
    await saveRow('locke', id, resultPatch(result));
  };

  const delLocke = async () => {
    if (!confirm('¿Mover este locke a la papelera? Se podrá restaurar más tarde.')) return;
    await softDelete('locke', id);
    navigate('/lockes');
  };

  const renderCard = (e: LocalRow) => {
    const entryId = String(e.id);
    const inLeague = teamIds.has(entryId);
    const medals = medalsOf(entryId);
    const isMvp = medals.some((m) => m.key === 'league_mvp' || m.key === 'game_mvp');
    const existsInEntries = entries.some((row) => row.id === entryId);
    const detailHref = existsInEntries
      ? activeStage?.snapshotId
        ? `/lockes/${id}/pokemon/${entryId}?stage=${encodeURIComponent(activeStage.snapshotId)}`
        : `/lockes/${id}/pokemon/${entryId}`
      : undefined;

    return (
      <div key={`${activeView}-${entryId}`} className="cardwrap">
        {isMvp && (
          <p className="mvp-tag">
            <CrownIcon size={13} />
            <span>MVP</span>
          </p>
        )}
        <PokemonCard data={cardForEntry(e, locke, medals)} detailHref={detailHref} />
        {isMine && existsInEntries && (
          <div className="actions" style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              className={inLeague ? 'btn btn--gold btn--sm' : 'btn btn--ghost btn--sm'}
              disabled={busyEntry === entryId}
              onClick={() => void toggleTeam(entryId)}
            >
              {inLeague ? 'En Equipo Liga' : '+ Equipo Liga'}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="page page--wide">
      <Breadcrumbs items={[{ label: 'Mis lockes', to: '/lockes' }, { label: String(locke.title ?? 'Locke') }]} />

      <div className="page__head">
        <div className="page__title-group">
          <div className="actions">
            <h1>{String(locke.title ?? 'Locke')}</h1>
            {gameDisplay ? (
              <span className="game-pill" style={{ ['--game-accent' as string]: meta.accent }}>
                <span className="game-pill__dot" />
                <span>{gameDisplay}</span>
                {meta.versionLabel && meta.versionLabel !== gameDisplay && <span>· {meta.versionLabel}</span>}
                {meta.generation && <span>· Gen {meta.generation}</span>}
              </span>
            ) : (
              <span className="game-pill game-pill--muted">
                <span className="game-pill__dot" />
                <span>Sin juego asignado</span>
              </span>
            )}
            <span className="pill" data-status={status}>{STATUS_LABEL[status] ?? status}</span>
            <span className="pill">{VISIBILITY_LABEL[visibility] ?? visibility}</span>
          </div>
          <p className="page__lead">
            {[
              meta.consoleLabel,
              locke.started_on ? `Inicio: ${new Date(String(locke.started_on)).toLocaleDateString('es-ES')}` : null,
              `${entries.length} Pokémon`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        <div className="page__actions">
          {isMine && (
            <>
              <button type="button" className="btn btn--secondary btn--sm" onClick={openGameEditor}>
                <EditIcon size={14} />
                <span>{gameDisplay ? 'Cambiar juego' : 'Etiquetar juego'}</span>
              </button>
              <Link to={`/lockes/${id}/pokemon/nuevo`} className="btn btn--primary">
                <PlusIcon size={16} />
                <span>Añadir Pokémon</span>
              </Link>
              <Link to={`/lockes/${id}/importar`} className="btn btn--secondary">
                <UploadIcon size={16} />
                <span>Importar</span>
              </Link>
            </>
          )}
          <Link to={`/hall/${id}`} className="btn btn--gold">
            <TrophyIcon size={16} />
            <span>Hall of Fame</span>
          </Link>
        </div>
      </div>

      {editingGame && isMine && (
        <form onSubmit={saveGameMeta} className="panel">
          <div className="section-head">
            <h2>Etiqueta de juego y generación</h2>
            <p className="muted small">
              Define a qué juego pertenece este locke para filtrarlo en el carrusel y usar los sprites/modelos 3D de su generación.
            </p>
          </div>
          <div className="form-grid">
            <label>
              Juego / edición del catálogo
              <select value={draftVersionId} onChange={(e) => setDraftVersionId(e.target.value)}>
                <option value="">(Sin edición del catálogo / Hackrom personalizado)</option>
                {groupedVersions.map(({ game, versions: gVersions }) => (
                  <optgroup key={game.id} label={game.name}>
                    {gVersions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {game.name} — {v.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              Nombre personalizado / Hackrom (opcional)
              <input
                placeholder="Ej. USUM Expanded, Radical Red…"
                value={draftCustomGame}
                onChange={(e) => setDraftCustomGame(e.target.value)}
              />
            </label>
            <label>
              Generación (sprites / 3D)
              <select value={draftGeneration} onChange={(e) => setDraftGeneration(e.target.value)}>
                <option value="">Automática según juego</option>
                <option value="1">Gen 1 (Game Boy)</option>
                <option value="2">Gen 2 (GB Color)</option>
                <option value="3">Gen 3 (GBA)</option>
                <option value="4">Gen 4 (DS)</option>
                <option value="5">Gen 5 (DS animados)</option>
                <option value="6">Gen 6 (3DS modelos 3D)</option>
                <option value="7">Gen 7 (3DS modelos 3D)</option>
                <option value="8">Gen 8 (Switch modelos 3D)</option>
                <option value="9">Gen 9 (Switch modelos 3D)</option>
              </select>
            </label>
          </div>
          <div className="actions">
            <button type="submit" className="btn btn--primary btn--sm" disabled={savingGame}>
              {savingGame ? 'Guardando…' : 'Guardar juego'}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditingGame(false)}>
              Cancelar
            </button>
          </div>
        </form>
      )}

      {isMine && (
        <nav className="page__subnav" aria-label="Herramientas del locke">
          <Link to={`/lockes/${id}/reconocimientos`} className="subnav__link">
            <CrownIcon size={15} />
            <span>Reconocimientos y Liga</span>
          </Link>
          <Link to={`/lockes/${id}/pvp`} className="subnav__link">
            <ShieldIcon size={15} />
            <span>Combates PvP</span>
          </Link>
          <Link to={`/lockes/${id}/archivos`} className="subnav__link">
            <FileIcon size={15} />
            <span>Archivos de partida</span>
          </Link>
          <Link to={`/hall/${id}`} className="subnav__link subnav__link--gold">
            <CameraIcon size={15} />
            <span>Abrir Salón</span>
          </Link>
        </nav>
      )}

      <div className="panel">
        <div className="section-head">
          <div>
            <h2>Estado de la aventura</h2>
            <p className="muted small">
              {resultLabel ? `Resultado: ${resultLabel}` : 'Aventura aún en progreso.'}
              {locke.finished_on ? ` · Finalizado el ${new Date(String(locke.finished_on)).toLocaleDateString('es-ES')}` : ''}
            </p>
          </div>
          {isMine && (
            <button type="button" className="btn btn--danger btn--sm" onClick={() => void delLocke()}>
              <TrashIcon size={14} />
              <span>Enviar a papelera</span>
            </button>
          )}
        </div>

        {!locke.finished_on && isMine && (
          <div className="actions">
            {RESULT_OPTIONS.map((opt) => (
              <button
                key={opt.result}
                type="button"
                className={opt.result === 'victory' ? 'btn btn--gold btn--sm' : 'btn btn--secondary btn--sm'}
                title={opt.help}
                onClick={() => void finish(opt.result)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {teamError && <p role="alert" className="msg msg--error">{teamError}</p>}
      {saveError && <p role="alert" className="msg msg--error">{saveError}</p>}

      {/* Selector de equipos por etapa (evita mostrar todos mezclados del tirón) */}
      <div className="stage-picker">
        <div className="actions">
          <LayersIcon size={18} />
          <div>
            <h2>
              {activeStage
                ? `Equipo: ${activeStage.label}`
                : activeView === 'league'
                  ? `Equipo de la Liga (${teamMembers.length}/${TEAM_MAX})`
                  : `Todos los Pokémon (${entries.length})`}
            </h2>
            {activeStage && <p className="muted small">{activeStage.subtitle}</p>}
          </div>
        </div>

        <div className="actions">
          {activeStage?.fileId && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={downloadingSave}
              onClick={() => void handleDownloadStageSave()}
            >
              <DownloadIcon size={14} />
              <span>{downloadingSave ? 'Descargando…' : 'Descargar .sav'}</span>
            </button>
          )}
          {isMine && activeStage?.snapshotId && (
            <>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={busyStage}
                onClick={() => void handleRenameStage()}
                title="Renombrar esta etapa"
              >
                <EditIcon size={14} />
                <span>Renombrar</span>
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={busyStage}
                onClick={() => void handleDeleteStage()}
                title="Eliminar esta etapa"
              >
                <TrashIcon size={14} />
                <span>Eliminar etapa</span>
              </button>
            </>
          )}
          <label style={{ minWidth: 185 }}>
            <span className="sr-only">Elegir equipo o etapa a visualizar</span>
            <select value={activeView} onChange={(e) => setSelectedView(e.target.value)}>
              {stageOptions.map((s) => (
                <option key={s.key} value={s.key}>
                  Etapa: {s.label} ({s.rows.length})
                </option>
              ))}
              <option value="league">Equipo de la Liga ({teamMembers.length}/{TEAM_MAX})</option>
              <option value="all">Todos los Pokémon ({entries.length})</option>
            </select>
          </label>
        </div>
      </div>

      {stageOptions.length > 1 && (
        <div className="seg" role="tablist" aria-label="Etapas del locke">
          {stageOptions.map((s) => (
            <button
              key={s.key}
              type="button"
              role="tab"
              aria-selected={activeView === s.key}
              onClick={() => setSelectedView(s.key)}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'league'}
            onClick={() => setSelectedView('league')}
          >
            Equipo Liga ({teamMembers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'all'}
            onClick={() => setSelectedView('all')}
          >
            Todos ({entries.length})
          </button>
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState
          icon={<PlusIcon size={24} />}
          title="Todavía no hay Pokémon en este locke"
          description="Añade fichas manualmente, importa .pk6 / Showdown o envía tu equipo desde LockeLauncher."
          action={
            isMine ? (
              <div className="actions">
                <Link to={`/lockes/${id}/pokemon/nuevo`} className="btn btn--primary">
                  <PlusIcon size={16} />
                  <span>Nuevo Pokémon</span>
                </Link>
                <Link to={`/lockes/${id}/importar`} className="btn btn--secondary">
                  <UploadIcon size={16} />
                  <span>Importar</span>
                </Link>
              </div>
            ) : undefined
          }
        />
      ) : displayedRows.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title={activeView === 'league' ? 'Equipo de la Liga vacío' : 'Sin Pokémon en esta vista'}
          description={
            activeView === 'league'
              ? 'Cambia a «Todos» o a una etapa para marcar los titulares del Equipo de la Liga.'
              : 'Selecciona otra etapa en el desplegable superior.'
          }
          action={
            <button type="button" className="btn btn--secondary" onClick={() => setSelectedView('all')}>
              Ver todos los Pokémon ({entries.length})
            </button>
          }
        />
      ) : (
        <div className={activeView === 'all' ? 'cards' : 'cards cards--team'}>{displayedRows.map(renderCard)}</div>
      )}
    </section>
  );
}
