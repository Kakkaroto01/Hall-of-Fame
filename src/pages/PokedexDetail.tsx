import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { DISPLAY_LANG } from '../config';
import { spriteCandidates } from '../catalog/sprites';
import { useSprite } from '../ui/useSprite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { TypeBadge } from '../ui/TypeBadge';
import { EmptyState } from '../ui/EmptyState';

function FormSprite({ pokeapiId, alt }: { pokeapiId: number; alt: string }) {
  const candidates = useMemo(() => spriteCandidates({ pokeapiId, set: 'home', shiny: false }), [pokeapiId]);
  const { url } = useSprite(candidates);
  return url ? (
    <img src={url} alt={alt} style={{ width: 108, height: 108, objectFit: 'contain' }} />
  ) : (
    <div className="dex-card__sprite" style={{ width: 108, height: 108 }}>
      <span className="muted small">#{pokeapiId}</span>
    </div>
  );
}

export function PokedexDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const speciesId = Number(id);
  const [names, setNames] = useState<NameTables | null>(null);

  useEffect(() => {
    loadNames(DISPLAY_LANG).then(setNames);
  }, []);

  const data = useLiveQuery(async () => {
    if (!Number.isFinite(speciesId) || speciesId <= 0) return { species: null, forms: [] };
    const [species, forms] = await Promise.all([
      db.species.get(speciesId),
      db.form.where('species_id').equals(speciesId).toArray(),
    ]);
    return { species: species ?? null, forms };
  }, [speciesId]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando especie…</p>
      </section>
    );
  }

  const fallbackName = names?.species[speciesId] ?? null;
  const species = data.species ?? (fallbackName ? { id: speciesId, name: fallbackName, generation: 0 } : null);
  const forms = data.forms;

  if (!species) {
    return (
      <section className="page">
        <EmptyState
          title="Especie no encontrada"
          action={<Link to="/pokedex" className="btn btn--primary">Volver al Pokédex</Link>}
        />
      </section>
    );
  }

  const displayName = names?.species[species.id] ?? species.name;

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Pokédex', to: '/pokedex' }, { label: `#${species.id} ${displayName}` }]} />

      <div className="page__head">
        <div className="page__title-group">
          <h1>#{String(species.id).padStart(4, '0')} {displayName}</h1>
          <p className="page__lead">
            {species.generation ? `Generación ${species.generation} · ` : ''}
            {forms.length} {forms.length === 1 ? 'forma registrada' : 'formas registradas'}
          </p>
        </div>
        <Link to="/pokedex" className="btn btn--secondary">Volver al Pokédex</Link>
      </div>

      {forms.length === 0 ? (
        <div className="panel" style={{ justifyItems: 'center', textAlign: 'center' }}>
          <FormSprite pokeapiId={species.id} alt={displayName} />
          <p className="muted small">
            Aún no hay formas detalladas descargadas en el catálogo local; mostrando sprite base.
          </p>
        </div>
      ) : (
        <div className="pokedex-grid">
          {forms.map((f) => {
            const types = [f.type1, f.type2].filter((t): t is string => Boolean(t));
            return (
              <div key={f.id} className="dex-card" style={{ alignItems: 'center', textAlign: 'center' }}>
                <FormSprite pokeapiId={f.pokeapi_id ?? species.id} alt={f.name} />
                <div>
                  <h3>{f.form_key === 'base' ? 'Forma base' : f.name}</h3>
                  {f.pokeapi_id && <p className="muted small">PokéAPI #{f.pokeapi_id}</p>}
                </div>
                <div className="dex-card__types" style={{ justifyContent: 'center' }}>
                  {types.map((t) => <TypeBadge key={t} type={t} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
