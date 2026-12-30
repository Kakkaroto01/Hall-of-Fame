import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, type LocalRow } from '../db/local';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { EmptyState } from '../ui/EmptyState';
import { LockeCard } from '../ui/LockeCard';
import { PlusIcon, TrophyIcon, UsersIcon } from '../ui/Icons';

export function HallList() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { resolveLockeGame, resolveForm, speciesNameOf } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [lockes, entries] = await Promise.all([
      db.locke.filter((l) => !l.deleted_at).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    return { lockes, entries };
  }, []);

  const lockes = data?.lockes ?? [];
  const entries = data?.entries ?? [];
  const mine = lockes.filter((l) => l.owner_id === me || (!l.owner_id && me));
  const others = lockes.filter((l) => l.owner_id !== me && l.owner_id != null);

  const entriesByLocke = new Map<string, LocalRow[]>();
  for (const e of entries) {
    const lid = String(e.locke_id ?? '');
    const list = entriesByLocke.get(lid) ?? [];
    list.push(e);
    entriesByLocke.set(lid, list);
  }

  const speciesInfoOf = (entry: LocalRow) => {
    const form = resolveForm(entry.form_id as string | undefined, entry);
    return { pokeapiId: form?.pokeapi_id ?? 0, label: speciesNameOf(form) };
  };

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Hall of Fame</h1>
          <p className="page__lead">
            Revive tus aventuras terminadas o en curso en formato Salón de la Fama y visita los de tus amigos.
          </p>
        </div>
      </div>

      <div className="section-head">
        <h2 className="section-title section-title--gold">
          <TrophyIcon size={18} />
          <span>Tus salones</span>
        </h2>
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Todavía no tienes ningún Hall of Fame"
          description="Crea tu primer locke y añade a tu equipo para inaugurar tu vitrina de campeones."
          action={
            <Link to="/lockes/nuevo" className="btn btn--primary">
              <PlusIcon size={16} />
              <span>Crear locke</span>
            </Link>
          }
        />
      ) : (
        <ul className="list">
          {mine.map((l) => (
            <LockeCard
              key={l.id}
              locke={l}
              meta={resolveLockeGame(l)}
              entries={entriesByLocke.get(l.id) ?? []}
              speciesNameFor={speciesInfoOf}
              primaryHref={`/hall/${l.id}`}
              hallHref={`/hall/${l.id}`}
              variant="hall"
            />
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: 8 }}>
            <h2 className="section-title">
              <UsersIcon size={18} />
              <span>De tus amigos</span>
            </h2>
          </div>
          <ul className="list">
            {others.map((l) => (
              <LockeCard
                key={l.id}
                locke={l}
                meta={resolveLockeGame(l)}
                entries={entriesByLocke.get(l.id) ?? []}
                speciesNameFor={speciesInfoOf}
                primaryHref={`/hall/${l.id}`}
                hallHref={`/hall/${l.id}`}
                variant="hall"
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
