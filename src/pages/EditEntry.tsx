import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow } from '../db/local';
import { cleanForRtdb, getFirebaseRtdb, rtdbRef, rtdbSet } from '../lib/firebase';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { changedPatch, entryToValues, valuesToPatch, type EntryValues } from '../domain/entryValues';
import { EntryForm } from '../ui/EntryForm';
import { SpeciesPicker } from '../ui/SpeciesPicker';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { TypeBadge } from '../ui/TypeBadge';
import { EmptyState } from '../ui/EmptyState';

export function EditEntry() {
  const { id: lockeId = '', entryId = '' } = useParams<{ id: string; entryId: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { names, forms, formsById, gameLabelOf, speciesNameOf } = useCatalogMaps();
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [entry, locke] = await Promise.all([
      db.pokemon_entry.get(entryId),
      db.locke.get(lockeId),
    ]);
    return { entry: entry ?? null, locke: locke ?? null };
  }, [entryId, lockeId]);

  useEffect(() => {
    if (data?.entry?.form_id) {
      setSelectedFormId((cur) => cur ?? (data.entry!.form_id as string));
    }
  }, [data?.entry]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando ficha…</p>
      </section>
    );
  }

  const { entry, locke } = data;
  if (!entry) {
    return (
      <section className="page">
        <EmptyState
          title="Ficha no encontrada"
          action={<Link to={`/lockes/${lockeId}`} className="btn btn--primary">Volver al locke</Link>}
        />
      </section>
    );
  }

  const meta = gameLabelOf(locke?.game_version_id as string | undefined);
  const currentForm = selectedFormId ? formsById.get(selectedFormId) : formsById.get(entry.form_id as string);
  const title = (entry.nickname as string | null) || speciesNameOf(currentForm);

  const save = async (v: EntryValues) => {
    setError(null);
    if (!selectedFormId) {
      setError('Selecciona una especie válida.');
      return;
    }
    const next = {
      form_id: selectedFormId,
      ...valuesToPatch(v),
    };
    const patch = changedPatch(entry, next);
    if (Object.keys(patch).length > 0) {
      const nextVersion = (typeof entry.version === 'number' ? entry.version : 1) + 1;
      await saveRow('pokemon_entry', entryId, { ...patch, version: nextVersion });
      const isEvolution = Boolean(patch.form_id && patch.form_id !== entry.form_id);
      const now = new Date().toISOString();
      const verRow = {
        id: `${entryId}:${nextVersion}`,
        entry_id: entryId,
        seq: nextVersion,
        event: (isEvolution ? 'evolved' : 'edited') as 'evolved' | 'edited',
        form_id: selectedFormId,
        snapshot: { ...next, version: nextVersion },
        created_at: now,
      };
      await db.entry_version.put(verRow);
      if (session?.uid) {
        void rtdbSet(
          rtdbRef(getFirebaseRtdb(), `hof/entry_version/${session.uid}/${entryId}/${nextVersion}`),
          cleanForRtdb(verRow),
        ).catch(() => undefined);
      }
    }
    navigate(`/lockes/${lockeId}/pokemon/${entryId}`);
  };

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: title, to: `/lockes/${lockeId}/pokemon/${entryId}` },
          { label: 'Editar' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Editar ficha</h1>
          <p className="page__lead">Los cambios de especie/forma quedarán registrados como evolución.</p>
        </div>
        <Link to={`/lockes/${lockeId}/pokemon/${entryId}`} className="btn btn--ghost">Cancelar</Link>
      </div>

      <div className="panel">
        {error && <p role="alert" className="msg msg--error">{error}</p>}
        <EntryForm
          key={entry.id}
          initial={entryToValues(entry)}
          names={names}
          features={meta.features ?? {}}
          submitLabel="Guardar cambios"
          onSubmit={save}
        >
          <SpeciesPicker
            names={names}
            forms={forms}
            label="Especie"
            initialFormId={entry.form_id as string}
            onChange={setSelectedFormId}
          />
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
