import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type FormRow, type SpeciesRow } from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { DISPLAY_LANG } from '../config';
import { spriteCandidates } from '../catalog/sprites';
import { useSprite } from '../ui/useSprite';
import { TYPE_NAME_ES } from '../ui/typeStyle';
import { TypeBadge } from '../ui/TypeBadge';
import { EmptyState } from '../ui/EmptyState';
import { BookOpenIcon, SearchIcon } from '../ui/Icons';

const PAGE_SIZE = 48;

function inferGen(id: number): number {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  if (id <= 809) return 7;
  if (id <= 905) return 8;
  return 9;
}

function PokedexCard({
  species,
  forms,
}: {
  species: SpeciesRow;
  forms: FormRow[];
}) {
  const baseForm = forms.find((f) => f.form_key === 'base') ?? forms[0];
  const pokeapiId = baseForm?.pokeapi_id ?? species.id;
  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: 'home', shiny: false }),
    [pokeapiId],
  );
  const { url } = useSprite(candidates);
  const types = [baseForm?.type1, baseForm?.type2].filter((t): t is string => Boolean(t));

  return (
    <Link to={`/pokedex/${species.id}`} className="dex-card">
      <div className="dex-card__head">
        <span>#{String(species.id).padStart(4, '0')}</span>
        <span>Gen {species.generation}</span>
      </div>
      <div className="dex-card__sprite">
        {url ? (
          <img src={url} alt={species.name} loading="lazy" />
        ) : (
          <span className="muted small">#{species.id}</span>
        )}
      </div>
      <div>
        <p className="dex-card__name">{species.name}</p>
        {forms.length > 1 && (
          <p className="muted small">{forms.length} formas</p>
        )}
      </div>
      {types.length > 0 && (
        <div className="dex-card__types">
          {types.map((t) => <TypeBadge key={t} type={t} />)}
        </div>
      )}
    </Link>
  );
}

export function Pokedex() {
  const [names, setNames] = useState<NameTables | null>(null);
  const [filterGeneration, setFilterGeneration] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<string>('');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    loadNames(DISPLAY_LANG).then(setNames);
  }, []);

  const catalog = useLiveQuery(async () => {
    const [species, forms] = await Promise.all([db.species.toArray(), db.form.toArray()]);
    return { species, forms };
  }, []);

  const speciesList = useMemo<SpeciesRow[]>(() => {
    const dbSpecies = catalog?.species ?? [];
    if (dbSpecies.length > 0) {
      return dbSpecies.map((s) => ({
        ...s,
        name: names?.species[s.id] ?? s.name,
      }));
    }
    if (!names) return [];
    const fallback: SpeciesRow[] = [];
    for (let i = 1; i < names.species.length; i++) {
      const n = names.species[i];
      if (n) fallback.push({ id: i, name: n, generation: inferGen(i) });
    }
    return fallback;
  }, [catalog?.species, names]);

  const formsBySpecies = useMemo(() => {
    const map = new Map<number, FormRow[]>();
    for (const f of catalog?.forms ?? []) {
      const list = map.get(f.species_id) ?? [];
      list.push(f);
      map.set(f.species_id, list);
    }
    return map;
  }, [catalog?.forms]);

  const generations = useMemo(
    () => Array.from(new Set(speciesList.map((s) => s.generation).filter(Boolean))).sort((a, b) => a - b),
    [speciesList],
  );

  const filteredSpecies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return speciesList.filter((s) => {
      if (filterGeneration !== null && s.generation !== filterGeneration) return false;
      if (q && !s.name.toLowerCase().includes(q) && !String(s.id).includes(q.replace(/^#/, ''))) {
        return false;
      }
      if (filterType) {
        const spForms = formsBySpecies.get(s.id) ?? [];
        if (!spForms.some((f) => f.type1 === filterType || f.type2 === filterType)) return false;
      }
      return true;
    });
  }, [speciesList, filterGeneration, filterType, search, formsBySpecies]);

  const shown = filteredSpecies.slice(0, limit);

  return (
    <section className="page page--wide">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Pokédex</h1>
          <p className="page__lead">
            Explora especies, generaciones y formas disponibles para tus lockes.
          </p>
        </div>
      </div>

      <div className="pokedex-toolbar">
        <label style={{ position: 'relative' }}>
          <span className="sr-only">Buscar especie</span>
          <SearchIcon
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--soft)' }}
          />
          <input
            type="search"
            placeholder="Buscar por nombre o #número…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            style={{ paddingLeft: 36 }}
          />
        </label>

        <select
          aria-label="Filtrar por generación"
          value={filterGeneration ?? ''}
          onChange={(e) => {
            setFilterGeneration(e.target.value ? Number(e.target.value) : null);
            setLimit(PAGE_SIZE);
          }}
        >
          <option value="">Todas las generaciones</option>
          {generations.map((g) => (
            <option key={g} value={g}>Generación {g}</option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo"
          value={filterType}
          onChange={(e) => {
            setFilterType(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        >
          <option value="">Todos los tipos</option>
          {Object.entries(TYPE_NAME_ES).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <p className="muted small">
        Mostrando {shown.length} de {filteredSpecies.length} especies
      </p>

      {filteredSpecies.length === 0 ? (
        <EmptyState
          icon={<BookOpenIcon size={24} />}
          title="No se encontraron especies"
          description="Prueba con otro nombre, número de Pokédex o limpia los filtros activos."
          action={
            (search || filterGeneration !== null || filterType) ? (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSearch('');
                  setFilterGeneration(null);
                  setFilterType('');
                }}
              >
                Limpiar filtros
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="pokedex-grid">
            {shown.map((s) => (
              <PokedexCard
                key={s.id}
                species={s}
                forms={formsBySpecies.get(s.id) ?? []}
              />
            ))}
          </div>
          {shown.length < filteredSpecies.length && (
            <div className="actions" style={{ justifyContent: 'center' }}>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
              >
                Cargar más ({filteredSpecies.length - shown.length} restantes)
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
