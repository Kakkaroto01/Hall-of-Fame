import { useEffect, useId, useMemo, useState } from 'react';
import type { NameTables } from '../catalog/names';
import type { FormRow } from '../db/local';

/** Busca una especie por nombre y, si tiene varias formas, deja elegirla. Emite el id de forma (o null). */
export function SpeciesPicker({
  names,
  forms,
  label = 'Especie',
  initialFormId,
  onChange,
}: {
  names: NameTables | null;
  forms: FormRow[];
  label?: string;
  initialFormId?: string | null;
  onChange: (formId: string | null) => void;
}) {
  const listId = useId();
  const [text, setText] = useState('');
  const [formId, setFormId] = useState(initialFormId ?? '');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (hydrated || !initialFormId || !names || forms.length === 0) return;
    const match = forms.find((f) => f.id === initialFormId);
    if (match) {
      const spName = names.species[match.species_id];
      if (spName) setText(spName);
      setFormId(match.id);
      setHydrated(true);
    }
  }, [hydrated, initialFormId, names, forms]);

  const speciesId = useMemo(() => {
    const k = text.trim().toLowerCase();
    if (!k || !names) return 0;
    const i = names.species.findIndex((n, idx) => idx > 0 && n.toLowerCase() === k);
    return i > 0 ? i : 0;
  }, [text, names]);

  const options = useMemo(() => forms.filter((f) => f.species_id === speciesId), [forms, speciesId]);
  const chosen = options.some((f) => f.id === formId)
    ? formId
    : options.find((f) => f.form_key === 'base')?.id ?? options[0]?.id ?? '';

  useEffect(() => {
    if (forms.length === 0 && initialFormId) return;
    onChange(chosen || null);
  }, [chosen, forms.length, initialFormId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="stack">
      <datalist id={listId}>
        {names?.species.map((n, i) => (i > 0 && n ? <option key={i} value={n} /> : null))}
      </datalist>
      <label>
        {label}
        <input
          list={listId}
          value={text}
          placeholder="Escribe el nombre de una especie…"
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
        />
      </label>
      {text && !speciesId && <p className="msg small">Elige una especie de la lista.</p>}
      {options.length > 1 && (
        <label>
          Forma
          <select value={chosen} onChange={(e) => setFormId(e.target.value)}>
            {options.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
