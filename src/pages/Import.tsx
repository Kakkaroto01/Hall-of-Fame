import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow } from '../db/local';
import { loadNames } from '../catalog/names';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { parsePk6 } from '../import/pk6';
import { parseShowdown } from '../import/showdown';
import { itemToInsert, prepareImport, type ImportItem } from '../import/plan';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { CheckIcon, UploadIcon } from '../ui/Icons';

export function Import() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { names, forms } = useCatalogMaps();

  const [items, setItems] = useState<ImportItem[]>([]);
  const [importedKeys, setImportedKeys] = useState<Set<string>>(new Set());
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const locke = useLiveQuery(() => db.locke.get(lockeId), [lockeId]);

  const checkDuplicate = async (fingerprint: string | null): Promise<string | null> => {
    if (!fingerprint || !lockeId) return null;
    const rows = await db.pokemon_entry
      .where('import_fingerprint')
      .equals(fingerprint)
      .filter((e) => e.locke_id === lockeId && !e.deleted_at)
      .toArray();
    return rows.length > 0 ? rows[0].id : null;
  };

  const buildPlan = async (inputs: { label: string; mon?: ReturnType<typeof parsePk6>; error?: string }[]) => {
    const display = names ?? (await loadNames('es'));
    const en = await loadNames('en');
    const filled = await Promise.all(
      inputs.map(async (inp) => ({
        ...inp,
        duplicateOf: inp.mon?.fingerprint ? await checkDuplicate(inp.mon.fingerprint) : null,
      })),
    );
    const plan = prepareImport(filled, {
      display,
      en,
      forms,
      findDuplicate: () => null,
    });
    const merged = plan.map((p, i) => ({
      ...p,
      duplicateOf: filled[i].duplicateOf ?? p.duplicateOf,
      action: (filled[i].duplicateOf ? 'skip' : p.action) as ImportItem['action'],
    }));
    setItems(merged);
    setImportedKeys(new Set());
  };

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    const inputs = await Promise.all(
      files.map(async (f) => {
        const bytes = new Uint8Array(await f.arrayBuffer());
        try {
          return { label: f.name, mon: parsePk6(bytes) };
        } catch (err: unknown) {
          return { label: f.name, error: (err as { message?: string })?.message ?? String(err) };
        }
      }),
    );
    await buildPlan(inputs);
  };

  const onText = async () => {
    if (!rawText.trim()) return;
    setError(null);
    try {
      const mons = parseShowdown(rawText);
      if (mons.length === 0) {
        setError('No se detectó ningún bloque de Pokémon Showdown válido.');
        return;
      }
      await buildPlan(mons.map((m, i) => ({ label: `Showdown #${i + 1}`, mon: m })));
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? String(err));
    }
  };

  const confirmItem = async (item: ImportItem) => {
    if (!lockeId || !item.mon || !item.formId) return;
    setSaving(true);
    try {
      const id = crypto.randomUUID();
      await saveRow('pokemon_entry', id, {
        ...itemToInsert(item, lockeId),
        owner_id: me,
        status: 'alive',
        version: 1,
      });
      setImportedKeys((prev) => new Set([...prev, item.key]));
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const readyItems = items.filter((it) => !it.error && it.formId && !it.duplicateOf && !importedKeys.has(it.key));

  const confirmAll = async () => {
    for (const item of readyItems) {
      await confirmItem(item);
    }
  };

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: 'Importar' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Importar Pokémon</h1>
          <p className="page__lead">
            Carga uno o varios archivos .pk6 de PKHeX o pega equipos de Pokémon Showdown con previsualización previa.
          </p>
        </div>
        <Link to={`/lockes/${lockeId}`} className="btn btn--ghost">Volver al locke</Link>
      </div>

      <div className="form-grid" style={{ alignItems: 'start' }}>
        <fieldset className="stack">
          <legend>Archivos .pk6 (PKHeX)</legend>
          <input type="file" accept=".pk6" multiple onChange={(e) => void onFiles(e)} />
          <p className="muted small">
            Admite selección múltiple de archivos .pk6 descifrados. Los .ek6 cifrados se rechazan automáticamente.
          </p>
        </fieldset>

        <fieldset className="stack">
          <legend>Texto de Pokémon Showdown</legend>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Pega aquí uno o varios Pokémon en formato Showdown…"
          />
          <button type="button" className="btn btn--primary" onClick={() => void onText()} disabled={!rawText.trim()}>
            <UploadIcon size={15} />
            <span>Previsualizar texto</span>
          </button>
        </fieldset>
      </div>

      {error && <p role="alert" className="msg msg--error">{error}</p>}

      {items.length > 0 && (
        <div className="stack">
          <div className="section-head">
            <h2>Previsualización ({items.length})</h2>
            {readyItems.length > 1 && (
              <button type="button" className="btn btn--primary btn--sm" disabled={saving} onClick={() => void confirmAll()}>
                Importar los {readyItems.length} válidos
              </button>
            )}
          </div>

          <ul className="list">
            {items.map((item) => {
              const done = importedKeys.has(item.key);
              return (
                <li key={item.key} className="item item--col">
                  <div className="item__row">
                    <div>
                      <h3>{item.label}</h3>
                      {item.error && <p role="alert" className="msg msg--error" style={{ marginTop: 6 }}>{item.error}</p>}
                    </div>
                    <div className="actions">
                      {done ? (
                        <span className="pill" data-status="won">
                          <CheckIcon size={13} />
                          <span>Importado</span>
                        </span>
                      ) : !item.error && item.formId ? (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => void confirmItem(item)}
                          disabled={saving}
                        >
                          {item.duplicateOf ? 'Importar igualmente' : 'Importar'}
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {!item.error && item.mon && (
                    <dl className="facts">
                      <dt>Especie</dt><dd>{item.mon.speciesName ?? '—'}</dd>
                      <dt>Nivel</dt><dd>{item.level ?? '—'}</dd>
                      <dt>Apodo</dt><dd>{item.mon.nickname ?? '—'}</dd>
                      <dt>Variocolor</dt><dd>{item.mon.isShiny ? 'Sí' : 'No'}</dd>
                    </dl>
                  )}

                  {item.warnings.length > 0 && (
                    <ul className="chips">
                      {item.warnings.map((w, i) => <li key={i} className="chip">{w}</li>)}
                    </ul>
                  )}

                  {item.duplicateOf && !done && (
                    <p className="muted small">Posible duplicado de una ficha ya guardada en este locke.</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
