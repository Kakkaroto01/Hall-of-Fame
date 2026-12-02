import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, softDelete } from '../db/local';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { PlusIcon, ShieldIcon, TrashIcon } from '../ui/Icons';

const WINNER_LABEL: Record<string, string> = {
  self: 'Ganaste tú',
  rival: 'Ganó el rival',
  draw: 'Empate',
};

export function LockePvp() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const [newPosition, setNewPosition] = useState<number>(1);
  const [newWinner, setNewWinner] = useState<'self' | 'rival' | 'draw'>('self');
  const [newNote, setNewNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const data = useLiveQuery(async () => {
    const [locke, matches] = await Promise.all([
      db.locke.get(lockeId),
      db.pvp_match.filter((m) => m.locke_id === lockeId && !m.deleted_at).toArray(),
    ]);
    return {
      locke: locke ?? null,
      matches: [...matches].sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0)),
    };
  }, [lockeId]);

  const locke = data?.locke ?? null;
  const matches = data?.matches ?? [];

  const addMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!lockeId) return;
    if (matches.some((m) => Number(m.position) === newPosition)) {
      setError(`Ya existe un combate en la posición #${newPosition}.`);
      return;
    }
    setSaving(true);
    try {
      await saveRow('pvp_match', crypto.randomUUID(), {
        locke_id: lockeId,
        owner_id: me,
        position: newPosition,
        winner: newWinner,
        note: newNote.trim() || null,
        version: 1,
      });
      setNewPosition((p) => Math.min(10, p + 1));
      setNewWinner('self');
      setNewNote('');
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const delMatch = async (matchId: string) => {
    if (!confirm('¿Eliminar este combate?')) return;
    await softDelete('pvp_match', matchId);
  };

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: 'Combates PvP' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Combates PvP</h1>
          <p className="page__lead">Registra los combates de tu locke frente a tu rival (uno por posición).</p>
        </div>
        <Link to={`/lockes/${lockeId}`} className="btn btn--secondary">Volver al locke</Link>
      </div>

      <form onSubmit={addMatch} className="panel form">
        <h2>Agregar combate</h2>
        <div className="form-grid">
          <label>
            Posición
            <input
              type="number"
              min={1}
              max={10}
              required
              value={newPosition}
              onChange={(e) => setNewPosition(Number(e.target.value))}
            />
          </label>
          <label>
            Ganador
            <select value={newWinner} onChange={(e) => setNewWinner(e.target.value as 'self' | 'rival' | 'draw')}>
              <option value="self">Ganaste tú</option>
              <option value="rival">Ganó el rival</option>
              <option value="draw">Empate</option>
            </select>
          </label>
        </div>
        <label>
          Nota (opcional)
          <input
            type="text"
            placeholder="Detalles del combate…"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
          />
        </label>
        {error && <p role="alert" className="msg msg--error">{error}</p>}
        <div>
          <button className="btn btn--primary" type="submit" disabled={saving}>
            <PlusIcon size={15} />
            <span>{saving ? 'Guardando…' : 'Registrar combate'}</span>
          </button>
        </div>
      </form>

      <div className="section-head">
        <h2>Combates registrados ({matches.length})</h2>
      </div>
      {matches.length === 0 ? (
        <EmptyState
          icon={<ShieldIcon size={24} />}
          title="Sin combates registrados"
          description="Usa el formulario superior para anotar los duelos de tu serie PvP."
        />
      ) : (
        <ul className="list">
          {matches.map((m) => (
            <li key={m.id} className="item">
              <div className="item__main">
                <div className="actions">
                  <h3>Combate #{String(m.position)}</h3>
                  <span
                    className="pill"
                    data-status={m.winner === 'self' ? 'won' : m.winner === 'rival' ? 'lost' : 'abandoned'}
                  >
                    {WINNER_LABEL[String(m.winner)] ?? String(m.winner)}
                  </span>
                </div>
                {Boolean(m.note) && <p className="muted small">{String(m.note)}</p>}
              </div>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                aria-label={`Eliminar combate ${String(m.position)}`}
                onClick={() => void delMatch(m.id)}
              >
                <TrashIcon size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
