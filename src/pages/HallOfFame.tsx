import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/local';
import { spriteCandidates, type SpriteSet } from '../catalog/sprites';
import { useAwards } from '../domain/useAwards';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { RESULT_OPTIONS, STATUS_LABEL, type LockeStatus } from '../domain/locke';
import { PokemonCard } from '../ui/PokemonCard';
import { useSprite } from '../ui/useSprite';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { CrownIcon, PlayIcon, SkullIcon, TrophyIcon } from '../ui/Icons';

function ParadeSprite({
  pokeapiId,
  spriteSet,
  shiny,
  label,
}: {
  pokeapiId: number;
  spriteSet: SpriteSet;
  shiny: boolean;
  label: string;
}) {
  const candidates = spriteCandidates({ pokeapiId, set: spriteSet, shiny });
  const { url } = useSprite(candidates);
  if (!url) return <div className="parade__ph">{label.slice(0, 2).toUpperCase()}</div>;
  return <img src={url} alt={label} />;
}

export function HallOfFame() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const [showParade, setShowParade] = useState(true);
  const { medalsOf, members } = useAwards(lockeId);
  const { resolveForm, gameLabelOf, speciesNameOf, cardForEntry } = useCatalogMaps();

  const data = useLiveQuery(async () => {
    const [locke, entries] = await Promise.all([
      db.locke.get(lockeId),
      db.pokemon_entry.where('locke_id').equals(lockeId).filter((e) => !e.deleted_at).toArray(),
    ]);
    return { locke: locke ?? null, entries };
  }, [lockeId]);

  useEffect(() => {
    if (!showParade) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowParade(false);
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => setShowParade(false), 4500);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [showParade]);

  if (data === undefined) {
    return (
      <section className="page">
        <p className="muted">Preparando Salón de la Fama…</p>
      </section>
    );
  }

  const { locke, entries } = data;
  if (!locke) {
    return (
      <section className="page">
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="Salón no encontrado"
          description="Este locke no existe o fue enviado a la papelera."
          action={<Link to="/hall" className="btn btn--primary">Volver a Hall of Fame</Link>}
        />
      </section>
    );
  }

  const meta = gameLabelOf(locke.game_version_id as string | undefined);
  const status = (locke.status as LockeStatus) ?? 'in_progress';
  const resultLabel = RESULT_OPTIONS.find((r) => r.result === locke.result)?.label;

  const teamIds = new Set(members.map((m) => m.entry_id));
  const leagueTeam = entries.filter((e) => teamIds.has(e.id));
  const paradeList = leagueTeam.length > 0 ? leagueTeam : entries.slice(0, 6);
  const others = entries.filter((e) => !teamIds.has(e.id) && e.status !== 'dead');
  const fallen = entries.filter((e) => !teamIds.has(e.id) && e.status === 'dead');

  const isMvpOf = (entryId: string) =>
    medalsOf(entryId).some((m) => m.key === 'league_mvp' || m.key === 'game_mvp' || m.key === 'series_mvp');

  if (showParade && paradeList.length > 0) {
    return (
      <section className="parade" role="dialog" aria-modal="true" aria-label="Entrada al Hall of Fame">
        <div>
          <p className="parade__kicker">Salón de la Fama</p>
          <h1 className="parade__title">{String(locke.title ?? 'Hall of Fame')}</h1>
          {(meta.gameName || meta.versionLabel) && (
            <p className="parade__sub">{[meta.gameName, meta.versionLabel].filter(Boolean).join(' · ')}</p>
          )}
          <ul className="parade__row">
            {paradeList.map((e, i) => {
              const form = resolveForm(e.form_id as string, e);
              const label = (e.nickname as string | null) || speciesNameOf(form);
              const mvp = isMvpOf(e.id);
              return (
                <li key={e.id} style={{ ['--i' as string]: String(i) }}>
                  <ParadeSprite
                    pokeapiId={form?.pokeapi_id ?? 0}
                    spriteSet={meta.spriteSet}
                    shiny={Boolean(e.is_shiny)}
                    label={label}
                  />
                  <span className="parade__name">{label}</span>
                  {mvp && (
                    <span className="parade__mvp">
                      <CrownIcon size={12} />
                      <span>MVP</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn--gold" onClick={() => setShowParade(false)}>
              Entrar a la vitrina
            </button>
          </div>
          <p className="small" style={{ color: '#94a3b8', marginTop: 10 }}>
            Pulsa Esc para omitir la animación
          </p>
        </div>
      </section>
    );
  }

  const renderCard = (e: (typeof entries)[number]) => {
    const medals = medalsOf(e.id);
    const mvp = isMvpOf(e.id);
    return (
      <div key={e.id} className="cardwrap">
        {mvp && (
          <p className="mvp-tag">
            <CrownIcon size={13} />
            <span>MVP</span>
          </p>
        )}
        <PokemonCard data={cardForEntry(e, locke, medals)} detailHref={`/lockes/${lockeId}/pokemon/${e.id}`} />
      </div>
    );
  };

  return (
    <section className="page page--wide hall">
      <Breadcrumbs
        items={[
          { label: 'Hall of Fame', to: '/hall' },
          { label: String(locke.title ?? 'Salón') },
        ]}
      />

      <div className="hall__hero">
        <div className="page__head">
          <div className="page__title-group">
            <div className="actions">
              <h1>{String(locke.title ?? 'Hall of Fame')}</h1>
              <span className="pill" data-status={status}>{STATUS_LABEL[status] ?? status}</span>
              {resultLabel && <span className="pill pill--gold">{resultLabel}</span>}
            </div>
            <p className="muted small">
              {[
                meta.gameName,
                meta.versionLabel,
                locke.started_on ? `Inicio: ${new Date(String(locke.started_on)).toLocaleDateString('es-ES')}` : null,
                locke.finished_on ? `Fin: ${new Date(String(locke.finished_on)).toLocaleDateString('es-ES')}` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="page__actions">
            {paradeList.length > 0 && (
              <button type="button" className="btn btn--gold btn--sm" onClick={() => setShowParade(true)}>
                <PlayIcon size={14} />
                <span>Repetir desfile</span>
              </button>
            )}
            <Link to={`/lockes/${lockeId}`} className="btn btn--secondary btn--sm">
              Gestionar locke
            </Link>
          </div>
        </div>

        <ul className="tally">
          <li><strong>{leagueTeam.length}</strong> en equipo de la Liga</li>
          <li><strong>{entries.length}</strong> fichas totales</li>
          <li><strong>{entries.filter((e) => e.status !== 'dead').length}</strong> vivos</li>
          <li><strong>{entries.filter((e) => e.status === 'dead').length}</strong> caídos</li>
        </ul>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<TrophyIcon size={24} />}
          title="La vitrina aún está vacía"
          description="Añade Pokémon a este locke para exhibirlos en su Hall of Fame."
          action={<Link to={`/lockes/${lockeId}`} className="btn btn--primary">Ir al locke</Link>}
        />
      ) : (
        <>
          {leagueTeam.length > 0 && (
            <>
              <div className="section-head">
                <h2 className="section-title">
                  <CrownIcon size={18} />
                  <span>Equipo Campeón de la Liga</span>
                </h2>
              </div>
              <div className="cards">{leagueTeam.map(renderCard)}</div>
            </>
          )}

          {others.length > 0 && (
            <>
              <div className="section-head" style={{ marginTop: 10 }}>
                <h2 className="section-title">
                  <TrophyIcon size={18} />
                  <span>{leagueTeam.length > 0 ? 'Otros compañeros destacados' : 'Equipo del locke'}</span>
                </h2>
              </div>
              <div className="cards">{others.map(renderCard)}</div>
            </>
          )}

          {fallen.length > 0 && (
            <>
              <div className="section-head" style={{ marginTop: 10 }}>
                <h2 className="section-title">
                  <SkullIcon size={18} />
                  <span>Caídos honorables</span>
                </h2>
              </div>
              <div className="cards">{fallen.map(renderCard)}</div>
            </>
          )}
        </>
      )}
    </section>
  );
}
