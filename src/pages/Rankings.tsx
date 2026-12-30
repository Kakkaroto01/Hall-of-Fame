import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { m } from 'motion/react';
import { db } from '../db/local';
import { spriteCandidates } from '../catalog/sprites';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { useSprite } from '../ui/useSprite';
import { EmptyState } from '../ui/EmptyState';
import { AmbientMotes } from '../ui/AmbientMotes';
import { CountUp, HOF_EASE } from '../ui/motion';
import { TypeIcon } from '../ui/TypeIcon';
import { TYPE_NAME_ES, typeSolidFor } from '../ui/typeStyle';
import { BarChartIcon, CrownIcon, SparkleDotIcon, TrophyIcon } from '../ui/Icons';

function RankSprite({ pokeapiId, shiny, alt, size = 92 }: { pokeapiId: number; shiny: boolean; alt: string; size?: number }) {
  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: 'home', shiny }),
    [pokeapiId, shiny],
  );
  const { url, onError } = useSprite(candidates);
  return url ? (
    <img
      src={url}
      alt={alt}
      className="podium__sprite"
      style={size !== 92 ? { width: size, height: size } : undefined}
      onError={onError}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <div className="dex-card__sprite" style={{ width: size, height: size }}>
      <span className="muted small">?</span>
    </div>
  );
}

type RankingsTab = 'records' | 'community';

export function Rankings() {
  const { resolveForm, resolveLockeGame, speciesNameOf } = useCatalogMaps();
  const [tabOverride, setTabOverride] = useState<RankingsTab | null>(null);

  const data = useLiveQuery(async () => {
    const [awards, entries, lockes, snapshots] = await Promise.all([
      db.award.filter((a) => !a.deleted_at).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
      db.locke.filter((l) => !l.deleted_at).toArray(),
      db.stage_snapshot.toArray(),
    ]);
    return { awards, entries, lockes, snapshots };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const lockeById = new Map(data.lockes.map((l) => [l.id, l]));
    const pointsByEntry: Record<string, number> = {};
    for (const a of data.awards) {
      const entryId = a.entry_id as string;
      pointsByEntry[entryId] = (pointsByEntry[entryId] || 0) + 1;
    }

    const stagesByEntry: Record<string, number> = {};
    for (const s of data.snapshots) {
      const ids = new Set<string>([
        ...(Array.isArray(s.entry_ids) ? s.entry_ids : []),
        ...(Array.isArray(s.team) ? s.team.map((m) => String(m.id ?? '')).filter(Boolean) : []),
      ]);
      for (const eid of ids) {
        stagesByEntry[eid] = (stagesByEntry[eid] || 0) + 1;
      }
    }

    const allEnriched = data.entries.map((e) => {
      const form = resolveForm(e.form_id as string, e);
      const locke = lockeById.get(e.locke_id as string);
      const meta = resolveLockeGame(locke);
      return {
        entry: e,
        form,
        meta,
        speciesName: speciesNameOf(form),
        lockeTitle: (locke?.title as string | undefined) ?? 'Locke',
        points: pointsByEntry[e.id] || 0,
        stages: stagesByEntry[e.id] || 0,
      };
    });

    const community = allEnriched
      .filter((r) => r.entry.visibility === 'community' && r.points > 0)
      .sort((a, b) => b.points - a.points);

    const wonCount = data.lockes.filter((l) => l.status === 'won').length;
    const shinyCount = data.entries.filter((e) => Boolean(e.is_shiny)).length;
    const aliveCount = data.entries.filter((e) => e.status !== 'dead').length;
    const deadCount = data.entries.filter((e) => e.status === 'dead').length;
    const survivalRate = data.entries.length > 0 ? Math.round((aliveCount / data.entries.length) * 100) : 0;

    // Top tipos utilizados
    const typeCounts = new Map<string, number>();
    for (const r of allEnriched) {
      for (const t of [r.form?.type1, r.form?.type2]) {
        if (t) typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
      }
    }
    const topTypes = Array.from(typeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    // Equipo histórico (prioriza medallas, luego etapas sobrevividas y nivel)
    const legends = [...allEnriched]
      .sort(
        (a, b) =>
          b.points - a.points ||
          b.stages - a.stages ||
          Number(b.entry.level ?? 0) - Number(a.entry.level ?? 0),
      )
      .slice(0, 6);

    // Veteranos con más etapas registradas
    const veterans = [...allEnriched]
      .filter((r) => r.stages > 0)
      .sort((a, b) => b.stages - a.stages || Number(b.entry.level ?? 0) - Number(a.entry.level ?? 0))
      .slice(0, 5);

    return {
      community,
      wonCount,
      shinyCount,
      aliveCount,
      deadCount,
      survivalRate,
      topTypes,
      legends,
      veterans,
      totalLockes: data.lockes.length,
      totalEntries: data.entries.length,
      totalAwards: data.awards.length,
    };
  }, [data, resolveForm, resolveLockeGame, speciesNameOf]);

  if (!stats) {
    return (
      <section className="page">
        <p className="muted">Cargando rankings…</p>
      </section>
    );
  }

  // Si no hay fichas comunitarias aún, abrimos "Mis récords" para que la pantalla sea útil desde el día 1
  const activeTab: RankingsTab = tabOverride ?? (stats.community.length > 0 ? 'community' : 'records');
  const podium = stats.community.slice(0, 3);
  const rest = stats.community.slice(3);
  const maxTypeCount = stats.topTypes[0]?.[1] ?? 1;

  return (
    <section className="page">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Rankings y récords</h1>
          <p className="page__lead">
            Consulta tus récords personales entre todos tus lockes o la clasificación compartida con la comunidad.
          </p>
        </div>
        <div className="seg" role="tablist" aria-label="Vista de rankings">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'records'}
            onClick={() => setTabOverride('records')}
          >
            Mis récords
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'community'}
            onClick={() => setTabOverride('community')}
          >
            Comunidad ({stats.community.length})
          </button>
        </div>
      </div>

      {activeTab === 'records' ? (
        stats.totalEntries === 0 && stats.totalLockes === 0 ? (
          <EmptyState
            icon={<TrophyIcon size={24} />}
            title="Aún no hay récords registrados"
            description="Crea tu primer locke y añade Pokémon para ver tu equipo histórico, tipos favoritos y supervivencia."
            action={<Link to="/lockes/nuevo" className="btn btn--primary">Crear primer locke</Link>}
          />
        ) : (
          <>
            <ul className="kpi-grid">
              <li className="kpi">
                <span className="kpi__label">Lockes registrados</span>
                <strong className="kpi__value"><CountUp value={stats.totalLockes} /></strong>
              </li>
              <li className="kpi kpi--gold">
                <span className="kpi__label">Victorias</span>
                <strong className="kpi__value"><CountUp value={stats.wonCount} /></strong>
              </li>
              <li className="kpi">
                <span className="kpi__label">Supervivencia</span>
                <strong className="kpi__value"><CountUp value={stats.survivalRate} suffix="%" /></strong>
              </li>
              <li className="kpi kpi--gold">
                <span className="kpi__label">Variocolor</span>
                <strong className="kpi__value"><CountUp value={stats.shinyCount} /></strong>
              </li>
              <li className="kpi">
                <span className="kpi__label">Medallas otorgadas</span>
                <strong className="kpi__value"><CountUp value={stats.totalAwards} /></strong>
              </li>
            </ul>

            {stats.legends.length > 0 && (
              <div className="panel panel--gold">
                <div className="section-head">
                  <div>
                    <h2 className="section-title section-title--gold">
                      <CrownIcon size={18} />
                      <span>Tu equipo histórico destacado</span>
                    </h2>
                    <p className="muted small">
                      Ordenados por medallas, etapas sobrevividas y nivel en todas tus partidas.
                    </p>
                  </div>
                </div>
                <div className="records-legends">
                  {stats.legends.map((item, idx) => {
                    const label = (item.entry.nickname as string | null) || item.speciesName;
                    return (
                      <Link
                        key={item.entry.id}
                        to={`/lockes/${item.entry.locke_id}/pokemon/${item.entry.id}`}
                        className="legend-tile"
                        data-dead={item.entry.status === 'dead'}
                      >
                        <span className="legend-tile__rank num">#{idx + 1}</span>
                        {Boolean(item.entry.is_shiny) && (
                          <span className="legend-tile__shiny" title="Variocolor">
                            <SparkleDotIcon size={12} />
                          </span>
                        )}
                        <RankSprite
                          pokeapiId={item.form?.pokeapi_id ?? 0}
                          shiny={Boolean(item.entry.is_shiny)}
                          alt={item.speciesName}
                          size={72}
                        />
                        <strong className="legend-tile__name">{label}</strong>
                        <span className="muted small">{item.lockeTitle}</span>
                        <div className="actions" style={{ justifyContent: 'center', gap: 4 }}>
                          {item.points > 0 && <span className="pill pill--gold">{item.points} med.</span>}
                          {item.stages > 0 && <span className="pill">{item.stages} etapas</span>}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="home-grid">
              {stats.topTypes.length > 0 && (
                <div className="panel">
                  <h2>Tipos más usados</h2>
                  <ul className="type-bars">
                    {stats.topTypes.map(([typeKey, count]) => {
                      const pct = Math.max(8, Math.round((count / maxTypeCount) * 100));
                      return (
                        <li key={typeKey} className="type-bar" style={{ ['--type-color' as string]: typeSolidFor(typeKey) }}>
                          <span className="type-bar__label">
                            <TypeIcon type={typeKey} size={18} />
                            <span>{TYPE_NAME_ES[typeKey] ?? typeKey}</span>
                          </span>
                          <div className="type-bar__track">
                            <span className="type-bar__fill" style={{ width: `${pct}%` }} />
                          </div>
                          <strong className="type-bar__val num">{count}</strong>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {stats.veterans.length > 0 && (
                <div className="panel">
                  <h2>Veteranos con más etapas</h2>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Pokémon</th>
                          <th>Locke</th>
                          <th style={{ textAlign: 'right' }}>Etapas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.veterans.map((v) => {
                          const label = (v.entry.nickname as string | null) || v.speciesName;
                          return (
                            <tr key={v.entry.id}>
                              <td>
                                <Link
                                  to={`/lockes/${v.entry.locke_id}/pokemon/${v.entry.id}`}
                                  style={{ fontWeight: 700, textDecoration: 'none' }}
                                >
                                  {label}
                                </Link>
                                {Boolean(v.entry.nickname) && (
                                  <span className="muted small" style={{ marginLeft: 6 }}>
                                    ({v.speciesName})
                                  </span>
                                )}
                              </td>
                              <td className="muted small">{v.lockeTitle}</td>
                              <td style={{ textAlign: 'right' }}>
                                <span className="pill pill--gold num">{v.stages}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )
      ) : stats.community.length === 0 ? (
        <EmptyState
          icon={<BarChartIcon size={24} />}
          title="Aún no hay Pokémon clasificados"
          description="Marca una ficha con visibilidad «Comunidad» y concédele reconocimientos para verla en el podio compartido."
          action={
            <div className="actions">
              <button type="button" className="btn btn--secondary" onClick={() => setTabOverride('records')}>
                Ver mis récords
              </button>
              <Link to="/lockes" className="btn btn--primary">Ir a mis lockes</Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="podium-arena">
            <AmbientMotes count={6} />
            <div className="podium">
              {podium.map((item, idx) => {
                const rank = idx + 1;
                const delay = rank === 3 ? 0.04 : rank === 2 ? 0.14 : 0.26;
                const label = (item.entry.nickname as string | null) || item.speciesName;
                return (
                  <m.div
                    key={item.entry.id}
                    className="podium__slot"
                    data-rank={rank}
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay, ease: HOF_EASE }}
                  >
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
                  </m.div>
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
