import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/local';
import { resolveConflict as resolveSyncConflict } from '../sync/engine';
import { showValue } from '../domain/history';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { CheckIcon } from '../ui/Icons';

const LABELS: Record<string, string> = {
  nickname: 'Apodo',
  level: 'Nivel',
  gender: 'Sexo',
  nature: 'Naturaleza',
  ability: 'Habilidad',
  moves: 'Movimientos',
  held_item: 'Objeto',
  is_shiny: 'Variocolor',
  stats: 'Estadísticas',
  ivs: 'IV',
  evs: 'EV',
  tera_type: 'Teratipo',
  visibility: 'Visibilidad',
};

type PickMode = 'local' | 'server' | 'custom';

export function ConflictResolver() {
  const conflicts = useLiveQuery(() => db.conflicts.where('status').equals('open').toArray(), []);
  const [resolving, setResolving] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, Record<string, { mode: PickMode; value: unknown }>>>({});

  if (conflicts === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando conflictos…</p>
      </section>
    );
  }

  const pickField = (conflictId: string, field: string, mode: PickMode, value: unknown) => {
    setChoices((prev) => ({
      ...prev,
      [conflictId]: {
        ...(prev[conflictId] ?? {}),
        [field]: { mode, value },
      },
    }));
  };

  const resolveConflict = async (conflict: (typeof conflicts)[number]) => {
    const picked = choices[conflict.id] ?? {};
    const fields = new Set([...Object.keys(conflict.local), ...Object.keys(conflict.server)]);
    const merged: Record<string, unknown> = {};
    for (const f of fields) {
      merged[f] = f in picked ? picked[f].value : conflict.local[f];
    }
    setResolving(conflict.id);
    try {
      await resolveSyncConflict(conflict.id, merged);
    } finally {
      setResolving(null);
    }
  };

  return (
    <section className="page page--wide">
      <Breadcrumbs items={[{ label: 'Perfil', to: '/perfil' }, { label: 'Conflictos' }]} />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Resolución de conflictos</h1>
          <p className="page__lead">
            Cuando una fila cambia en dos dispositivos sin conexión, conservamos ambas versiones para que elijas qué mantener.
          </p>
        </div>
        <Link to="/lockes" className="btn btn--secondary">Volver a mis lockes</Link>
      </div>

      {conflicts.length === 0 ? (
        <EmptyState
          icon={<CheckIcon size={24} />}
          title="No hay conflictos pendientes"
          description="Todos tus cambios locales y en la nube están en sintonía."
          action={<Link to="/" className="btn btn--primary">Ir al inicio</Link>}
        />
      ) : (
        <div className="stack">
          {conflicts.map((conflict) => {
            const fields = Array.from(new Set([...Object.keys(conflict.local), ...Object.keys(conflict.server)]));
            const current = choices[conflict.id] ?? {};

            return (
              <div key={conflict.id} className="panel">
                <div className="section-head">
                  <div>
                    <h2>Conflicto en {conflict.table}</h2>
                    <p className="muted small">ID: {conflict.id}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => void resolveConflict(conflict)}
                    disabled={resolving === conflict.id}
                  >
                    {resolving === conflict.id ? 'Resolviendo…' : 'Aplicar y resolver'}
                  </button>
                </div>

                <div className="conflict-grid">
                  <div className="conflict-col">
                    <h3>Tu versión (local)</h3>
                    {fields.map((f) => (
                      <div key={f} className="small">
                        <span className="muted">{LABELS[f] ?? f}: </span>
                        <strong>{showValue(conflict.local[f])}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="conflict-col conflict-col--server">
                    <h3>Servidor</h3>
                    {fields.map((f) => (
                      <div key={f} className="small">
                        <span className="muted">{LABELS[f] ?? f}: </span>
                        <strong>{showValue(conflict.server[f])}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="conflict-col">
                    <h3>Versión final</h3>
                    {fields.map((f) => {
                      const entry = current[f] ?? { mode: 'local' as PickMode, value: conflict.local[f] };
                      return (
                        <div key={f} className="stack" style={{ gap: 4, paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
                          <strong className="small">{LABELS[f] ?? f}</strong>
                          <label className="choice small">
                            <input
                              type="radio"
                              name={`merge-${conflict.id}-${f}`}
                              checked={entry.mode === 'local'}
                              onChange={() => pickField(conflict.id, f, 'local', conflict.local[f])}
                            />
                            <span>Local ({showValue(conflict.local[f])})</span>
                          </label>
                          <label className="choice small">
                            <input
                              type="radio"
                              name={`merge-${conflict.id}-${f}`}
                              checked={entry.mode === 'server'}
                              onChange={() => pickField(conflict.id, f, 'server', conflict.server[f])}
                            />
                            <span>Servidor ({showValue(conflict.server[f])})</span>
                          </label>
                          <label className="choice small">
                            <input
                              type="radio"
                              name={`merge-${conflict.id}-${f}`}
                              checked={entry.mode === 'custom'}
                              onChange={() => pickField(conflict.id, f, 'custom', entry.value ?? '')}
                            />
                            <span>Otro:</span>
                            <input
                              type="text"
                              value={entry.mode === 'custom' ? String(entry.value ?? '') : ''}
                              onFocus={() => {
                                if (entry.mode !== 'custom') pickField(conflict.id, f, 'custom', String(entry.value ?? ''));
                              }}
                              onChange={(e) => pickField(conflict.id, f, 'custom', e.target.value)}
                              style={{ padding: '4px 8px', fontSize: '0.82rem' }}
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
