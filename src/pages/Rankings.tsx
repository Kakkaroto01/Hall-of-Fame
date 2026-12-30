import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/local';
import { spriteCandidates } from '../catalog/sprites';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { useSprite } from '../ui/useSprite';
import { EmptyState } from '../ui/EmptyState';
import { BarChartIcon, CrownIcon } from '../ui/Icons';

function RankSprite({ pokeapiId, shiny, alt }: { pokeapiId: number; shiny: boolean; alt: string }) {
  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: 'home', shiny }),
    [pokeapiId, shiny],
  );
  const { url, onError } = useSprite(candidates);
  return url ? (
    <img src={url} alt={alt} className="podium__sprite" onError={onError} loading="lazy" decoding="async" />
  ) : (
    <div className="dex-card__sprite" style={{ width: 84, height: 84 }}>
      <span className="muted small">?</span>
    </div>
  );
}

export function Rankings() {
  const { resolveForm, speciesNameOf } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [awards, entries, lockes] = await Promise.all([
      db.award.filter((a) => !a.deleted_at).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
      db.locke.filter((l) => !l.deleted_at).toArray(),
    ]);
    return { awards, entries, lockes };
  }, []);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Cargando rankings…</p>
      </section>
    );
  }

  const lockeById = new Map(data.lockes.map((l) => [l.id, l]));
  const pointsByEntry: Record<string, number> = {};
  for (const a of data.awards) {
    const entryId = a.entry_id as string;
    pointsByEntry[entryId] = (pointsByEntry[entryId] || 0) + 1;
  }

  const ranked = data.entries
    .filter((e) => e.visibility === 'community')
    .map((e) => {
      const form = resolveForm(e.form_id as string, e);
      const locke = lockeById.get(e.locke_id as string);
      return {
        entry: e,
        form,
        speciesName: speciesNameOf(form),
        lockeTitle: (locke?.title as string | undefined) ?? 'Locke',
        points: pointsByEntry[e.id] || 0,
      };
    })
    .filter((r) => r.points > 0)
    .sort((a, b) => b.points - a.points);

  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Rankings</h1>
          <p className="page__lead">
            Clasificación de Pokémon legendarios con visibilidad «Comunidad» según sus reconocimientos.
          </p>
        </div>
      </div>

      {ranked.length === 0 ? (
        <EmptyState
          icon={<BarChartIcon size={24} />}
          title="Aún no hay Pokémon clasificados"
          description="Marca una ficha con visibilidad «Comunidad» y concédele reconocimientos para verla en el podio."
          action={<Link to="/lockes" className="btn btn--primary">Ir a mis lockes</Link>}
        />
      ) : (
        <>
          <div className="podium-arena">
            <div className="podium">
              {podium.map((item, idx) => {
                const rank = idx + 1;
                const label = (item.entry.nickname as string | null) || item.speciesName;
                return (
                  <div key={item.entry.id} className="podium__slot" data-rank={rank}>
                    <Link
                      to={`/lockes/${item.entry.locke_id}/pokemon/${item.entry.id}`}
                      className="podium__card"
                      data-rank={rank}
                    >
                      <span className="podium__rank">
                        {rank === 1 && <CrownIcon size={14} />}
                        #{rank}
                      </span>
                      <RankSprite
                        pokeapiId={item.form?.pokeapi_id ?? 0}
                        shiny={Boolean(item.entry.is_shiny)}
                        alt={item.speciesName}
                      />
                      <div>
                        <h3>{label}</h3>
                        <p className="muted small">
                          {item.speciesName} · {item.lockeTitle}
                        </p>
                      </div>
                      <span className="podium__pts">{item.points} pts</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>

          {rest.length > 0 && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Pokémon</th>
                    <th>Aventura</th>
                    <th style={{ textAlign: 'right' }}>Puntos</th>
                  </tr>
                </thead>
                <tbody>
                  {rest.map((item, i) => {
                    const label = (item.entry.nickname as string | null) || item.speciesName;
                    return (
                      <tr key={item.entry.id}>
                        <td className="muted"><strong>{i + 4}</strong></td>
                        <td>
                          <Link
                            to={`/lockes/${item.entry.locke_id}/pokemon/${item.entry.id}`}
                            style={{ fontWeight: 700, textDecoration: 'none' }}
                          >
                            {label}
                          </Link>
                          {Boolean(item.entry.nickname) && (
                            <span className="muted small" style={{ marginLeft: 6 }}>
                              ({item.speciesName})
                            </span>
                          )}
                        </td>
                        <td className="muted small">{item.lockeTitle}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800 }}>{item.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
