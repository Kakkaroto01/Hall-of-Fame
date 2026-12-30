import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { LocalRow } from '../db/local';
import type { ResolvedLockeGame } from '../domain/useCatalogMaps';
import { STATUS_LABEL, VISIBILITY_LABEL, type LockeStatus, type Visibility } from '../domain/locke';
import { spriteCandidates } from '../catalog/sprites';
import { useSprite } from './useSprite';
import { RestoreIcon, TrashIcon, TrophyIcon } from './Icons';

function MiniPartySprite({
  pokeapiId,
  spriteSet,
  shiny,
  dead,
  label,
}: {
  pokeapiId: number;
  spriteSet: ResolvedLockeGame['spriteSet'];
  shiny: boolean;
  dead: boolean;
  label: string;
}) {
  const candidates = useMemo(
    () => spriteCandidates({ pokeapiId, set: spriteSet, shiny }),
    [pokeapiId, spriteSet, shiny],
  );
  const { url, onError } = useSprite(candidates);
  return (
    <li className="party-strip__slot" data-dead={dead} title={label}>
      {url ? (
        <img src={url} alt={label} loading="lazy" decoding="async" onError={onError} />
      ) : (
        <span className="muted" style={{ fontSize: '0.62rem', fontWeight: 700 }}>•</span>
      )}
    </li>
  );
}

export function LockeCard({
  locke,
  meta,
  entries,
  speciesNameFor,
  primaryHref,
  hallHref,
  variant = 'locke',
  showVisibility = false,
  isTrash = false,
  busy = false,
  onTrash,
  onRestore,
}: {
  locke: LocalRow;
  meta: ResolvedLockeGame;
  entries: LocalRow[];
  speciesNameFor: (entry: LocalRow) => { pokeapiId: number; label: string };
  primaryHref: string;
  hallHref: string;
  variant?: 'locke' | 'hall';
  showVisibility?: boolean;
  isTrash?: boolean;
  busy?: boolean;
  onTrash?: () => void;
  onRestore?: () => void;
}) {
  const status = (locke.status as LockeStatus) ?? 'in_progress';
  const visibility = (locke.visibility as Visibility) ?? 'private';
  const started = locke.started_on ? new Date(String(locke.started_on)).toLocaleDateString('es-ES') : null;
  const title = String(locke.title ?? 'Sin título');
  const shortFallback = (meta.versionLabel || meta.gameName || 'HOF').replace(/^Pokémon\s+/i, '').slice(0, 12);
  const shownParty = entries.slice(0, 6);
  const extraCount = Math.max(0, entries.length - 6);

  return (
    <li
      className="locke-card"
      style={{ ['--card-accent' as string]: meta.accent }}
    >
      <Link to={primaryHref} className="locke-card__cover" aria-label={`Abrir ${title}`}>
        {meta.coverUrl ? (
          <img src={meta.coverUrl} alt={meta.gameName ?? title} loading="lazy" decoding="async" />
        ) : (
          <span className="locke-card__cover-fallback">{shortFallback}</span>
        )}
      </Link>

      <div className="locke-card__body">
        <div className="stack" style={{ gap: 6 }}>
          <div className="locke-card__head">
            <h3 className="locke-card__title">
              <Link to={primaryHref}>{title}</Link>
            </h3>
            <div className="actions" style={{ gap: 6 }}>
              <span className="pill" data-status={status}>
                {STATUS_LABEL[status] ?? status}
              </span>
              {showVisibility && (
                <span className="pill">{VISIBILITY_LABEL[visibility] ?? visibility}</span>
              )}
            </div>
          </div>

          <div className="actions" style={{ gap: 6 }}>
            {meta.gameName ? (
              <span className="game-pill" style={{ ['--game-accent' as string]: meta.accent }}>
                <span className="game-pill__dot" />
                <span>{meta.gameName}</span>
                {meta.versionLabel && meta.versionLabel !== meta.gameName && <span>· {meta.versionLabel}</span>}
                {meta.generation && <span>· Gen {meta.generation}</span>}
              </span>
            ) : (
              <span className="game-pill game-pill--muted">
                <span className="game-pill__dot" />
                <span>Sin juego asignado</span>
              </span>
            )}
            <span className="muted small">
              {[started, `${entries.length} Pokémon`].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>

        <div className="locke-card__foot">
          {shownParty.length > 0 ? (
            <ul className="party-strip" aria-label="Vista previa del equipo">
              {shownParty.map((e) => {
                const { pokeapiId, label } = speciesNameFor(e);
                return (
                  <MiniPartySprite
                    key={e.id}
                    pokeapiId={pokeapiId}
                    spriteSet={meta.spriteSet}
                    shiny={Boolean(e.is_shiny)}
                    dead={e.status === 'dead'}
                    label={(e.nickname as string | null) || label}
                  />
                );
              })}
              {extraCount > 0 && <li className="party-strip__more">+{extraCount}</li>}
            </ul>
          ) : (
            <span className="muted small">Sin equipo registrado</span>
          )}

          <div className="actions" style={{ gap: 6 }}>
            {isTrash && onRestore ? (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={onRestore}
                disabled={busy}
              >
                <RestoreIcon size={14} />
                <span>{busy ? 'Restaurando…' : 'Restaurar'}</span>
              </button>
            ) : variant === 'hall' ? (
              <Link to={hallHref} className="btn btn--gold btn--sm">
                <TrophyIcon size={14} />
                <span>Entrar al Salón</span>
              </Link>
            ) : (
              <>
                <Link to={hallHref} className="btn btn--ghost btn--sm">
                  <TrophyIcon size={14} />
                  <span>Hall</span>
                </Link>
                <Link to={primaryHref} className="btn btn--secondary btn--sm">
                  Abrir
                </Link>
                {onTrash && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={onTrash}
                    disabled={busy}
                    aria-label={`Mover ${title} a la papelera`}
                  >
                    <TrashIcon size={14} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
