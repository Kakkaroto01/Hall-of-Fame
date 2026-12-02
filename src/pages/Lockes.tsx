import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, saveRow, softDelete } from '../db/local';
import { STATUS_LABEL, VISIBILITY_LABEL, type LockeStatus, type Visibility } from '../domain/locke';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { EmptyState } from '../ui/EmptyState';
import { PlusIcon, RestoreIcon, SwordsIcon, TrashIcon, TrophyIcon } from '../ui/Icons';

type FilterTab = 'all' | 'in_progress' | 'finished' | 'trash';

export function Lockes() {
  const { gameLabelOf } = useCatalogMaps();
  const [tab, setTab] = useState<FilterTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [allLockes, allEntries] = await Promise.all([
      db.locke.toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    return { lockes: allLockes, entries: allEntries };
  }, []);

  const allLockes = data?.lockes ?? [];
  const live = allLockes.filter((l) => !l.deleted_at);
  const trashed = allLockes.filter((l) => Boolean(l.deleted_at));

  const visible = live
    .filter((l) => {
      if (tab === 'in_progress') return l.status === 'in_progress';
      if (tab === 'finished') return l.status !== 'in_progress';
      return true;
    })
    .sort((a, b) =>
      String(b.started_on ?? b.updated_at ?? '').localeCompare(String(a.started_on ?? a.updated_at ?? '')),
    );

  const shown = tab === 'trash' ? trashed : visible;

  const entryCountOf = (lockeId: string) =>
    (data?.entries ?? []).filter((e) => e.locke_id === lockeId).length;

  const moveToTrash = async (id: string) => {
    if (!confirm('¿Mover este locke a la papelera? Podrás restaurarlo más tarde.')) return;
    setBusyId(id);
    try {
      await softDelete('locke', id);
    } finally {
      setBusyId(null);
    }
  };

  const restore = async (id: string) => {
    setBusyId(id);
    try {
      await saveRow('locke', id, { deleted_at: null });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Mis lockes</h1>
          <p className="page__lead">
            Cada aventura conserva su propio equipo, reglas, combates y Hall of Fame.
          </p>
        </div>
        <div className="page__actions">
          <Link to="/lockes/nuevo" className="btn btn--primary">
            <PlusIcon size={16} />
            <span>Nuevo locke</span>
          </Link>
        </div>
      </div>

      <div className="seg" role="tablist" aria-label="Filtrar lockes">
        <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>
          Todos ({live.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'in_progress'}
          onClick={() => setTab('in_progress')}
        >
          En curso ({live.filter((l) => l.status === 'in_progress').length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'finished'}
          onClick={() => setTab('finished')}
        >
          Finalizados ({live.filter((l) => l.status !== 'in_progress').length})
        </button>
        <button type="button" role="tab" aria-selected={tab === 'trash'} onClick={() => setTab('trash')}>
          Papelera ({trashed.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={tab === 'trash' ? <TrashIcon size={24} /> : <SwordsIcon size={24} />}
          title={tab === 'trash' ? 'La papelera está vacía' : 'No hay lockes en esta vista'}
          description={
            tab === 'trash'
              ? 'Los lockes que envíes a la papelera aparecerán aquí para poder recuperarlos.'
              : 'Empieza una nueva aventura para registrar tus capturas, caídos y campeones.'
          }
          action={
            tab !== 'trash' ? (
              <Link to="/lockes/nuevo" className="btn btn--primary">
                <PlusIcon size={16} />
                <span>Nuevo locke</span>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="list">
          {shown.map((l) => {
            const meta = gameLabelOf(l.game_version_id as string | undefined);
            const status = (l.status as LockeStatus) ?? 'in_progress';
            const visibility = (l.visibility as Visibility) ?? 'private';
            const count = entryCountOf(l.id);
            return (
              <li key={l.id} className="item">
                <div className="item__main">
                  <div className="actions">
                    <h2>
                      <Link to={`/lockes/${l.id}`}>{String(l.title ?? 'Sin título')}</Link>
                    </h2>
                    <span className="pill" data-status={status}>
                      {STATUS_LABEL[status] ?? status}
                    </span>
                    <span className="pill">{VISIBILITY_LABEL[visibility] ?? visibility}</span>
                  </div>
                  <p className="muted small">
                    {[meta.gameName, meta.versionLabel, `${count} Pokémon`]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="actions">
                  {tab === 'trash' ? (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => void restore(l.id)}
                      disabled={busyId === l.id}
                    >
                      <RestoreIcon size={14} />
                      <span>{busyId === l.id ? 'Restaurando…' : 'Restaurar'}</span>
                    </button>
                  ) : (
                    <>
                      <Link to={`/hall/${l.id}`} className="btn btn--ghost btn--sm">
                        <TrophyIcon size={14} />
                        <span>Hall</span>
                      </Link>
                      <Link to={`/lockes/${l.id}`} className="btn btn--secondary btn--sm">
                        Ver
                      </Link>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => void moveToTrash(l.id)}
                        disabled={busyId === l.id}
                        aria-label={`Mover ${String(l.title ?? 'locke')} a la papelera`}
                      >
                        <TrashIcon size={14} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
