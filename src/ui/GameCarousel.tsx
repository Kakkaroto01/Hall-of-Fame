import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SPRITE_BASE } from '../catalog/sprites';
import './carousel.css';

export interface CarouselGame {
  id: string;
  gameId?: string;
  versionId?: string | null;
  name: string;
  kind: 'main' | 'remake' | 'spinoff' | 'hackrom' | 'fangame';
  groupName: string;
  accent: string;
  coverUrl?: string | null;
  versions: string[];
  consoleLabel?: string;
  generation?: number | null;
  gradient?: [string, string];
  mascotIds?: number[];
  lockeCount?: number;
}

const KIND_LABEL: Partial<Record<CarouselGame['kind'], string>> = {
  remake: 'Remake',
  spinoff: 'Spin-off',
  hackrom: 'Hackrom',
  fangame: 'Fangame',
};

function CoverVisual({ game }: { game: CarouselGame }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [hidden, setHidden] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setCoverFailed(false);
  }, [game.coverUrl]);

  if (game.coverUrl && !coverFailed) {
    return (
      <>
        <img
          className="hof-game__bg-bleed"
          src={game.coverUrl}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <img
          className="hof-game__bg-cover"
          src={game.coverUrl}
          alt={game.name}
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setCoverFailed(true)}
        />
        <span className="hof-game__case-gloss" aria-hidden="true" />
      </>
    );
  }

  const shown = (game.mascotIds ?? []).slice(0, 2);
  if (shown.length === 0) return null;

  return (
    <div className={`hof-game__artworks hof-game__artworks--${shown.length}`} aria-hidden="true">
      {shown.map((id) =>
        hidden[id] ? null : (
          <img
            key={id}
            src={`${DEFAULT_SPRITE_BASE}/other/official-artwork/${id}.png`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setHidden((prev) => ({ ...prev, [id]: true }))}
          />
        ),
      )}
    </div>
  );
}

/**
 * Selector de juegos en carrusel de portadas coleccionables:
 * soporta arrastre con ratón/táctil (swipe), rueda del ratón, flechas laterales y teclado.
 */
export function GameCarousel({
  games,
  selectedId,
  onSelect,
  onOpen,
  openLabel = (n) => `Ver lockes de ${n}`,
  hideOpenButton = false,
}: {
  games: CarouselGame[];
  selectedId?: string;
  onSelect?: (g: CarouselGame) => void;
  onOpen: (g: CarouselGame) => void;
  openLabel?: (shortName: string, game: CarouselGame) => string;
  hideOpenButton?: boolean;
}) {
  const track = useRef<HTMLUListElement>(null);
  const raf = useRef(0);
  const dragRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [dragging, setDragging] = useState(false);

  const [active, setActive] = useState(() => {
    const idx = games.findIndex((g) => g.id === selectedId);
    return idx >= 0 ? idx : 0;
  });
  const current = games[Math.min(active, Math.max(0, games.length - 1))];

  useEffect(() => {
    if (!selectedId) return;
    const idx = games.findIndex((g) => g.id === selectedId);
    if (idx >= 0 && idx !== active) {
      setActive(idx);
      const target = track.current?.children[idx] as HTMLElement | undefined;
      target?.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, games.length]);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const c = child as HTMLElement;
      const dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      const d = Math.min(1, dist / Math.max(1, el.clientWidth / 2));
      const signed = (c.offsetLeft + c.offsetWidth / 2 - mid) / Math.max(1, el.clientWidth / 2);
      c.style.setProperty('--d', String(d));
      c.style.setProperty('--tilt', String(Math.max(-1, Math.min(1, signed))));
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive((prev) => (prev === best ? prev : best));
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el) return;
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(measure);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf.current);
    };
  }, [measure, games.length]);

  useEffect(() => {
    if (current) onSelect?.(current);
  }, [current, onSelect]);

  const go = (i: number) => {
    const el = track.current;
    const clamped = Math.max(0, Math.min(games.length - 1, i));
    const target = el?.children[clamped] as HTMLElement | undefined;
    setActive(clamped);
    target?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType === 'touch') return; // En táctil usamos el scroll nativo ultrafluido con snap
    const el = track.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setDragging(true);
    el.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!dragRef.current.active || !track.current) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) dragRef.current.moved = true;
    track.current.scrollLeft = dragRef.current.scrollLeft - dx;
  };

  const finishDrag = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    track.current?.releasePointerCapture?.(e.pointerId);
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 60);
  };

  const onWheel = (e: React.WheelEvent<HTMLUListElement>) => {
    const el = track.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(active - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(games.length - 1);
    }
  };

  if (games.length === 0 || !current) {
    return <p className="hof-carousel__empty">Aún no hay juegos en esta vista.</p>;
  }

  return (
    <section className="hof-carousel" aria-roledescription="carrusel" aria-label="Portadas de juegos">
      <div className="hof-carousel__head">
        <p className="hof-carousel__group" aria-live="polite">
          {current.consoleLabel || current.groupName}
        </p>
        {typeof current.lockeCount === 'number' && (
          <span className="pill pill--gold">
            {current.lockeCount} {current.lockeCount === 1 ? 'locke jugado' : 'lockes jugados'}
          </span>
        )}
      </div>

      <div className="hof-carousel__row">
        <button
          type="button"
          className="hof-carousel__arrow"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          aria-label="Juego anterior"
        >
          ‹
        </button>

        <ul
          className="hof-carousel__track"
          ref={track}
          tabIndex={0}
          data-dragging={dragging}
          onKeyDown={onKey}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onWheel={onWheel}
          aria-label="Lista de juegos"
        >
          {games.map((g, i) => {
            const gradStart = g.gradient?.[0] ?? g.accent;
            const gradEnd = g.gradient?.[1] ?? `color-mix(in srgb, ${g.accent} 45%, #0b0f19)`;
            const hasCover = Boolean(g.coverUrl);
            return (
              <li
                key={g.id}
                className="hof-game"
                data-active={i === active}
                data-has-cover={hasCover}
                style={{
                  ['--accent' as string]: g.accent,
                  ['--grad-a' as string]: gradStart,
                  ['--grad-b' as string]: gradEnd,
                }}
              >
                <button
                  type="button"
                  className="hof-game__cover"
                  tabIndex={-1}
                  aria-label={`${g.name}${KIND_LABEL[g.kind] ? `, ${KIND_LABEL[g.kind]}` : ''}`}
                  onClick={() => {
                    if (dragRef.current.moved) return;
                    if (i === active) onOpen(g);
                    else go(i);
                  }}
                >
                  <CoverVisual game={g} />
                  {!hasCover && <span className="hof-game__shine" aria-hidden="true" />}

                  <div className="hof-game__top">
                    {!hasCover ? (
                      <span className="hof-game__console">
                        {g.generation ? `GEN ${g.generation}` : KIND_LABEL[g.kind] ?? 'JUEGO'}
                      </span>
                    ) : (
                      <span />
                    )}
                    {typeof g.lockeCount === 'number' && g.lockeCount > 0 && (
                      <span className="hof-game__count" title={`${g.lockeCount} lockes`}>
                        {g.lockeCount}
                      </span>
                    )}
                  </div>

                  {!hasCover && (
                    <div className="hof-game__bottom">
                      <span className="hof-game__name">{g.name.replace(/^Pokémon /, '')}</span>
                      {KIND_LABEL[g.kind] && <span className="hof-game__kind">{KIND_LABEL[g.kind]}</span>}
                    </div>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          className="hof-carousel__arrow"
          onClick={() => go(active + 1)}
          disabled={active === games.length - 1}
          aria-label="Juego siguiente"
        >
          ›
        </button>
      </div>

      <div className="hof-carousel__info">
        <p className="hof-carousel__versions">
          <strong>{current.name}</strong>
          {current.versions.length > 1 ? ` · ${current.versions.join(' / ')}` : ''}
        </p>
        {!hideOpenButton && (
          <button type="button" className="hof-carousel__open" onClick={() => onOpen(current)}>
            {openLabel(current.name.replace(/^Pokémon /, ''), current)}
          </button>
        )}
        <p className="muted small" style={{ fontSize: '0.76rem' }}>
          Desliza con el ratón o el dedo, usa la rueda o las flechas
        </p>
      </div>
    </section>
  );
}
