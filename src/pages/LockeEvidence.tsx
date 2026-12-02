import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, softDelete } from '../db/local';
import { useAwards } from '../domain/useAwards';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { CameraIcon, PlusIcon, TrashIcon } from '../ui/Icons';

const KIND_LABEL: Record<string, string> = {
  text: 'Texto',
  link: 'Enlace',
  image: 'Imagen',
  video_link: 'Vídeo',
};

export function LockeEvidence() {
  const { id: lockeId = '', entryId = '' } = useParams<{ id: string; entryId: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { awards, categories } = useAwards(lockeId);

  const [newKind, setNewKind] = useState<'text' | 'link' | 'image' | 'video_link'>('text');
  const [newContent, setNewContent] = useState('');
  const [newAwardId, setNewAwardId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const data = useLiveQuery(async () => {
    const [locke, entry, evidences] = await Promise.all([
      db.locke.get(lockeId),
      db.pokemon_entry.get(entryId),
      db.evidence.filter((e) => e.entry_id === entryId && !e.deleted_at).toArray(),
    ]);
    return { locke: locke ?? null, entry: entry ?? null, evidences };
  }, [lockeId, entryId]);

  const entryAwards = awards.filter((a) => a.entry_id === entryId && !a.deleted_at);
  const evidences = data?.evidences ?? [];

  const addEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!entryId || !lockeId) return;
    if (!newContent.trim()) {
      setError('El contenido es obligatorio.');
      return;
    }
    setSaving(true);
    try {
      await saveRow('evidence', crypto.randomUUID(), {
        entry_id: entryId,
        locke_id: lockeId,
        owner_id: me,
        award_id: newAwardId || null,
        kind: newKind,
        content: newContent.trim(),
        visibility: 'private',
        created_at: new Date().toISOString(),
        version: 1,
      });
      setNewContent('');
      setNewAwardId('');
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const delEvidence = async (id: string) => {
    if (!confirm('¿Eliminar esta evidencia?')) return;
    await softDelete('evidence', id);
  };

  const labelOfAward = (awardId?: string | null) => {
    if (!awardId) return 'General';
    const aw = entryAwards.find((a) => a.id === awardId);
    const cat = categories.find((c) => c.id === aw?.category_id);
    return cat?.name ?? 'Reconocimiento';
  };

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(data?.locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: String(data?.entry?.nickname ?? 'Ficha'), to: `/lockes/${lockeId}/pokemon/${entryId}` },
          { label: 'Evidencias' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Evidencias</h1>
          <p className="page__lead">Guarda capturas, enlaces a combates o relatos vinculados a este ejemplar.</p>
        </div>
        <Link to={`/lockes/${lockeId}/pokemon/${entryId}`} className="btn btn--secondary">
          Volver a la ficha
        </Link>
      </div>

      <form onSubmit={addEvidence} className="panel form">
        <h2>Agregar evidencia</h2>
        <div className="form-grid">
          <label>
            Tipo
            <select value={newKind} onChange={(e) => setNewKind(e.target.value as 'text' | 'link' | 'image' | 'video_link')}>
              <option value="text">Texto</option>
              <option value="link">Enlace</option>
              <option value="image">Imagen (URL)</option>
              <option value="video_link">Vídeo (enlace)</option>
            </select>
          </label>
          <label>
            Reconocimiento vinculado (opcional)
            <select value={newAwardId} onChange={(e) => setNewAwardId(e.target.value)}>
              <option value="">Ninguno</option>
              {entryAwards.map((a) => (
                <option key={a.id} value={a.id}>{labelOfAward(a.id)}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Contenido
          <input
            type={newKind === 'link' || newKind === 'video_link' || newKind === 'image' ? 'url' : 'text'}
            placeholder={newKind === 'text' ? 'Describe la hazaña…' : 'https://…'}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
        </label>
        {error && <p role="alert" className="msg msg--error">{error}</p>}
        <div>
          <button className="btn btn--primary" type="submit" disabled={saving}>
            <PlusIcon size={15} />
            <span>{saving ? 'Guardando…' : 'Agregar evidencia'}</span>
          </button>
        </div>
      </form>

      <div className="section-head">
        <h2>Evidencias guardadas ({evidences.length})</h2>
      </div>
      {evidences.length === 0 ? (
        <EmptyState
          icon={<CameraIcon size={24} />}
          title="Sin evidencias guardadas"
          description="Añade pruebas o recuerdos para respaldar los reconocimientos de este Pokémon."
        />
      ) : (
        <ul className="list">
          {evidences.map((ev) => (
            <li key={ev.id} className="item">
              <div className="item__main">
                <div className="actions">
                  <span className="pill">{KIND_LABEL[String(ev.kind)] ?? String(ev.kind)}</span>
                  <span className="pill pill--gold">{labelOfAward(ev.award_id as string | null)}</span>
                </div>
                <p>{String(ev.content ?? '')}</p>
                {Boolean(ev.created_at) && (
                  <p className="muted small">{new Date(String(ev.created_at)).toLocaleDateString('es-ES')}</p>
                )}
              </div>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                aria-label="Eliminar evidencia"
                onClick={() => void delEvidence(ev.id)}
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
