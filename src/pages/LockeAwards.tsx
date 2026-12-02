import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { addTeamMember, db, removeTeamMember, saveRow, softDelete } from '../db/local';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { canAddToTeam, TEAM_MAX } from '../domain/awards';
import { Medal } from '../ui/Medal';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { CrownIcon, PlusIcon, TrashIcon } from '../ui/Icons';

export function LockeAwards() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { resolveForm, speciesNameOf } = useCatalogMaps();
  const { awards, categories, members } = useAwards(lockeId);

  const [selectedEntryId, setSelectedEntryId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const data = useLiveQuery(async () => {
    const [locke, entries] = await Promise.all([
      db.locke.get(lockeId),
      db.pokemon_entry.where('locke_id').equals(lockeId).filter((e) => !e.deleted_at).toArray(),
    ]);
    return { locke: locke ?? null, entries };
  }, [lockeId]);

  const locke = data?.locke ?? null;
  const entries = data?.entries ?? [];
  const entryById = new Map(entries.map((e) => [e.id, e]));
  const teamIds = new Set(members.map((m) => m.entry_id));

  const labelOfEntry = (entryId: string) => {
    const e = entryById.get(entryId);
    if (!e) return entryId;
    const form = resolveForm(e.form_id as string, e);
    return (e.nickname as string | null) || speciesNameOf(form);
  };

  const handleAddTeam = async (entryId: string) => {
    const check = canAddToTeam(members, lockeId, entryId);
    if (!check.ok) {
      setError(check.reason ?? 'El equipo de la Liga ya está completo.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await addTeamMember(lockeId, entryId);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveTeam = async (entryId: string) => {
    setSaving(true);
    setError(null);
    try {
      await removeTeamMember(lockeId, entryId);
    } finally {
      setSaving(false);
    }
  };

  const giveAward = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const entryId = selectedEntryId || entries[0]?.id;
    const categoryId = selectedCategoryId || categories[0]?.id;
    if (!entryId || !categoryId) {
      setError('Selecciona un Pokémon y una categoría.');
      return;
    }
    setSaving(true);
    try {
      await saveRow('award', crypto.randomUUID(), {
        entry_id: entryId,
        locke_id: lockeId,
        owner_id: me,
        category_id: categoryId,
        note: note.trim() || null,
        version: 1,
      });
      setNote('');
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? 'No se pudo conceder el reconocimiento.'));
    } finally {
      setSaving(false);
    }
  };

  const revokeAward = async (awardId: string) => {
    await softDelete('award', awardId);
  };

  const activeAwards = awards.filter((a) => !a.deleted_at);

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: 'Reconocimientos' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Reconocimientos y Liga</h1>
          <p className="page__lead">Elige los titulares de la Liga (máx. {TEAM_MAX}) y otorga medallas a tus héroes.</p>
        </div>
        <Link to={`/lockes/${lockeId}`} className="btn btn--secondary">Volver al locke</Link>
      </div>

      {error && <p role="alert" className="msg msg--error">{error}</p>}

      <div className="panel">
        <h2>Equipo de la Liga ({members.length}/{TEAM_MAX})</h2>
        {members.length === 0 ? (
          <p className="muted small">Ningún Pokémon seleccionado todavía.</p>
        ) : (
          <ul className="list">
            {members.map((m) => (
              <li key={m.entry_id} className="item">
                <div className="item__main">
                  <h3>{labelOfEntry(m.entry_id)}</h3>
                  <p className="muted small">Titular en el Equipo de la Liga</p>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => void handleRemoveTeam(m.entry_id)}
                  disabled={saving}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}

        {members.length < TEAM_MAX && entries.some((e) => !teamIds.has(e.id)) && (
          <div className="actions">
            {entries
              .filter((e) => !teamIds.has(e.id))
              .map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => void handleAddTeam(e.id)}
                  disabled={saving}
                >
                  <PlusIcon size={14} />
                  <span>{labelOfEntry(e.id)}</span>
                </button>
              ))}
          </div>
        )}
      </div>

      <form onSubmit={giveAward} className="panel form">
        <h2 className="section-title">
          <CrownIcon size={18} />
          <span>Conceder reconocimiento</span>
        </h2>
        <div className="form-grid">
          <label>
            Pokémon
            <select
              value={selectedEntryId || entries[0]?.id || ''}
              onChange={(e) => setSelectedEntryId(e.target.value)}
            >
              {entries.length === 0 && <option value="">Sin fichas</option>}
              {entries.map((e) => (
                <option key={e.id} value={e.id}>{labelOfEntry(e.id)}</option>
              ))}
            </select>
          </label>
          <label>
            Categoría
            <select
              value={selectedCategoryId || categories[0]?.id || ''}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
            >
              {categories.length === 0 && <option value="">Sin categorías</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Motivo / historia (opcional)
          <input
            placeholder="Ej. Barrió al equipo de Cynthia con 2 PS restantes"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div>
          <button type="submit" className="btn btn--gold" disabled={saving || entries.length === 0 || categories.length === 0}>
            <PlusIcon size={15} />
            <span>{saving ? 'Concediendo…' : 'Conceder medalla'}</span>
          </button>
        </div>
      </form>

      <div className="section-head">
        <h2>Reconocimientos otorgados ({activeAwards.length})</h2>
      </div>
      {activeAwards.length === 0 ? (
        <p className="muted small">Todavía no has concedido reconocimientos manuales en este locke.</p>
      ) : (
        <ul className="list">
          {activeAwards.map((a) => {
            const cat = categories.find((c) => c.id === a.category_id);
            const key = cat?.key ?? cat?.id ?? 'custom';
            return (
              <li key={a.id} className="item">
                <div className="actions">
                  <Medal medalKey={key} label={cat?.name ?? 'Medalla'} size={24} />
                  <div>
                    <h3>{labelOfEntry(a.entry_id as string)} · {cat?.name ?? 'Categoría'}</h3>
                    {Boolean(a.note) && <p className="muted small">{String(a.note)}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  aria-label="Revocar reconocimiento"
                  onClick={() => void revokeAward(a.id)}
                >
                  <TrashIcon size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
