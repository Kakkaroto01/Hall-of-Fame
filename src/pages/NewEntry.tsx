import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow } from '../db/local';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { emptyValues, valuesToPatch, type EntryValues } from '../domain/entryValues';
import { EntryForm } from '../ui/EntryForm';
import { SpeciesPicker } from '../ui/SpeciesPicker';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { TypeBadge } from '../ui/TypeBadge';

export function NewEntry() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const navigate = useNavigate();
  const { names, forms, formsById, gameLabelOf } = useCatalogMaps();

  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const locke = useLiveQuery(() => db.locke.get(lockeId), [lockeId]);
  const currentForm = selectedFormId ? formsById.get(selectedFormId) : undefined;
  const meta = gameLabelOf(locke?.game_version_id as string | undefined);

  const save = async (v: EntryValues) => {
    setError(null);
    if (!lockeId || !selectedFormId) {
      setError('Selecciona una especie válida de la lista antes de guardar.');
      return;
    }
    const id = crypto.randomUUID();
    await saveRow('pokemon_entry', id, {
      locke_id: lockeId,
      owner_id: me,
      form_id: selectedFormId,
      ...valuesToPatch(v),
      status: 'alive',
      source: 'manual',
      version: 1,
    });
    navigate(`/lockes/${lockeId}`);
  };

  if (locke === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando locke…</p>
      </section>
    );
  }

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: 'Nuevo Pokémon' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Nuevo Pokémon</h1>
          <p className="page__lead">Registra un ejemplar nuevo para este locke.</p>
        </div>
        <Link to={`/lockes/${lockeId}`} className="btn btn--ghost">Cancelar</Link>
      </div>

      <div className="panel">
        {forms.length === 0 && (
          <p className="msg small">
            El catálogo de formas aún no está cargado en local; si no aparecen sugerencias, sincroniza primero tu catálogo.
          </p>
        )}
        {error && <p role="alert" className="msg msg--error">{error}</p>}
        <EntryForm
          initial={emptyValues()}
          names={names}
          features={meta.features ?? {}}
          submitLabel="Guardar ficha"
          onSubmit={save}
        >
          <SpeciesPicker names={names} forms={forms} label="Especie" onChange={setSelectedFormId} />
          {currentForm && (
            <div className="actions">
              <span className="muted small">{currentForm.name}</span>
              <TypeBadge type={currentForm.type1} />
              {currentForm.type2 && <TypeBadge type={currentForm.type2} />}
            </div>
          )}
        </EntryForm>
      </div>
    </section>
  );
}
