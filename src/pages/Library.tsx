import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, softDelete } from '../db/local';
import { VISIBILITY_LABEL, type Visibility } from '../domain/locke';
import { ensureOfficialCategories } from '../domain/officialCategories';
import { Medal } from '../ui/Medal';
import { EmptyState } from '../ui/EmptyState';
import { LayersIcon, PlusIcon, TrashIcon } from '../ui/Icons';

export function Library() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newVisibility, setNewVisibility] = useState<Visibility>('private');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void ensureOfficialCategories();
  }, []);

  const categories = useLiveQuery(
    () => db.category.filter((c) => !c.deleted_at).toArray(),
    [],
    [],
  );

  const official = categories.filter((c) => c.kind === 'official');
  const custom = categories.filter((c) => c.kind === 'custom');

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const id = crypto.randomUUID();
      await saveRow('category', id, {
        kind: 'custom',
        owner_id: me,
        name: newName.trim(),
        description: newDescription.trim() || null,
        selection: 'manual',
        scores_points: false,
        visibility: newVisibility,
        revision: 1,
        version: 1,
      });
      setNewName('');
      setNewDescription('');
      setNewVisibility('private');
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const removeCustom = async (id: string) => {
    if (!confirm('¿Mover esta categoría a la papelera?')) return;
    await softDelete('category', id);
  };

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Biblioteca de categorías</h1>
          <p className="page__lead">
            Las categorías oficiales puntúan en rankings; las personales te permiten crear medallas propias para tus lockes.
          </p>
        </div>
      </div>

      <form onSubmit={createCategory} className="panel form">
        <h2>Crear categoría personal</h2>
        <div className="form-grid">
          <label>
            Nombre
            <input
              required
              placeholder="Ej. Salvavidas del equipo"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </label>
          <label>
            Visibilidad
            <select value={newVisibility} onChange={(e) => setNewVisibility(e.target.value as Visibility)}>
              <option value="private">Privada (solo tú)</option>
              <option value="friends">Amigos</option>
              <option value="community">Comunidad (descubrible)</option>
            </select>
          </label>
        </div>
        <label>
          Descripción (opcional)
          <input
            placeholder="Cuándo se concede esta medalla…"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
          />
        </label>
        {error && <p role="alert" className="msg msg--error">{error}</p>}
        <div>
          <button className="btn btn--primary" type="submit" disabled={saving}>
            <PlusIcon size={15} />
            <span>{saving ? 'Creando…' : 'Crear categoría'}</span>
          </button>
        </div>
      </form>

      <div className="section-head">
        <h2>Oficiales ({official.length})</h2>
      </div>
      {official.length === 0 ? (
        <p className="muted small">Sin categorías oficiales cargadas en local todavía.</p>
      ) : (
        <ul className="list">
          {official.map((c) => (
            <li key={c.id} className="item">
              <div className="actions">
                <Medal medalKey={String(c.key ?? c.id)} label={String(c.name)} size={24} />
                <div>
                  <h3>{String(c.name)}</h3>
                  <p className="muted small">{String(c.description ?? 'Categoría oficial')}</p>
                </div>
              </div>
              <span className="pill pill--gold">Oficial</span>
            </li>
          ))}
        </ul>
      )}

      <div className="section-head">
        <h2>Tus categorías ({custom.length})</h2>
      </div>
      {custom.length === 0 ? (
        <EmptyState
          icon={<LayersIcon size={24} />}
          title="Sin categorías personales"
          description="Crea arriba tu primera medalla personalizada para premiar hazañas concretas de tu partida."
        />
      ) : (
        <ul className="list">
          {custom.map((c) => {
            const vis = (c.visibility as Visibility) ?? 'private';
            return (
              <li key={c.id} className="item">
                <div className="actions">
                  <Medal medalKey={String(c.key ?? c.id)} label={String(c.name)} size={24} />
                  <div>
                    <h3>{String(c.name)}</h3>
                    <p className="muted small">
                      {c.description ? `${String(c.description)} · ` : ''}
                      revisión {String(c.revision ?? 1)}
                    </p>
                  </div>
                </div>
                <div className="actions">
                  <span className="pill">{VISIBILITY_LABEL[vis] ?? vis}</span>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    aria-label={`Eliminar ${String(c.name)}`}
                    onClick={() => void removeCustom(c.id)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
