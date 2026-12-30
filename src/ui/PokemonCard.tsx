import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { StatBlock } from '../import/types';
import { animatedUrl, spriteCandidates, type SpriteSet } from '../catalog/sprites';
import { resolveMoveInfo } from '../catalog/moves';
import { useNames } from '../catalog/useNames';
import { Medal } from './Medal';
import { SparkleDotIcon, SyncIcon } from './Icons';
import { TypeIcon } from './TypeIcon';
import { darkTintFor, pastelFor, TYPE_NAME_ES, typeSolidFor } from './typeStyle';
import { useSprite } from './useSprite';
import './card.css';

export interface CardAward { key: string; label?: string; note?: string | null }

export interface CardData {
  nickname: string | null;
  speciesName: string;
  formName?: string | null;
  level: number | null;
  types: [string, string | null];
  gender: 'M' | 'F' | 'N' | null;
  shiny: boolean;
  dead: boolean;
  deathNote?: string | null;
  pokeapiId: number;
  spriteSet: SpriteSet;
  /** Sprite elegido por el usuario o de un fangame (tiene prioridad) */
  spriteUrl?: string | null;
  nature?: string | null;
  ability?: string | null;
  heldItem?: string | null;
  moves: string[];
  stats: StatBlock | null;
  ivs: StatBlock | null;
  evs: StatBlock | null;
  awards: CardAward[];
}

const STATS: { key: keyof StatBlock; label: string }[] = [
  { key: 'hp', label: 'PS' }, { key: 'atk', label: 'Ataque' }, { key: 'def', label: 'Defensa' },
  { key: 'spa', label: 'At. Esp.' }, { key: 'spd', label: 'Def. Esp.' }, { key: 'spe', label: 'Velocidad' },
];
const GENDER = { M: ['♂', 'Macho'], F: ['♀', 'Hembra'], N: ['', 'Sin sexo'] } as const;

export function PokemonCard({ data, spriteBase, startFlipped = false, detailHref }: {
  data: CardData; spriteBase?: string; startFlipped?: boolean; detailHref?: string;
}) {
  const [flipped, setFlipped] = useState(startFlipped);
  const [playing, setPlaying] = useState(0);
  const cardRef = useRef<HTMLElement>(null);
  const zoom = useRef<HTMLDialogElement>(null);
  const front = useRef<HTMLElement>(null);
  const back = useRef<HTMLElement>(null);

  useEffect(() => {
    front.current?.toggleAttribute('inert', flipped);
    back.current?.toggleAttribute('inert', !flipped);
  }, [flipped]);

  const candidates = spriteCandidates({ pokeapiId: data.pokeapiId, set: data.spriteSet, shiny: data.shiny, base: spriteBase });
  const { url, loading, onError: onStaticError } = useSprite(candidates, data.spriteUrl);
  const anim = data.spriteUrl ? null : animatedUrl({ pokeapiId: data.pokeapiId, set: data.spriteSet, shiny: data.shiny, base: spriteBase });
  const nameTables = useNames();

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setPlaying(0), 2800);
    return () => clearTimeout(t);
  }, [playing]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || flipped) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const hyp = Math.min(1, Math.hypot(px - 0.5, py - 0.5) * 1.9);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--bg-x', `${(37 + px * 26).toFixed(1)}%`);
    el.style.setProperty('--bg-y', `${(33 + py * 34).toFixed(1)}%`);
    el.style.setProperty('--hyp', hyp.toFixed(3));
    if (!reduced) {
      el.style.setProperty('--rx', `${((0.5 - py) * 11).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((px - 0.5) * 11).toFixed(2)}deg`);
    }
    el.dataset.hovering = 'true';
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.dataset.hovering = 'false';
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--hyp', '0');
    el.style.setProperty('--bg-x', '50%');
    el.style.setProperty('--bg-y', '50%');
  };

  const title = data.nickname || data.speciesName;
  const showSpecies = data.nickname
    ? data.formName || data.speciesName
    : data.formName && data.formName !== data.speciesName
      ? data.formName
      : null;
  const [g, gLabel] = data.gender ? GENDER[data.gender] : ['', ''];
  const onSprite = () => (anim ? setPlaying((n) => n + 1) : zoom.current?.showModal());
  const shown = playing && anim ? anim : url;
  const pixelated = data.spriteSet !== 'home' && data.spriteSet !== 'x-y';
  const hasMvp = data.awards.some((a) => a.key === 'league_mvp' || a.key === 'game_mvp' || a.key === 'series_mvp');
  const isFoil = data.shiny || hasMvp;

  const cardStyle = {
    ['--tint' as string]: pastelFor(data.types[0]),
    ['--tint-dark' as string]: darkTintFor(data.types[0]),
    ['--type-solid' as string]: typeSolidFor(data.types[0]),
  };

  return (
    <article
      ref={cardRef}
      className="hof-card"
      data-flipped={flipped}
      data-dead={data.dead}
      data-shiny={data.shiny}
      data-foil={isFoil}
      data-hovering="false"
      style={cardStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`Ficha de ${title}`}
    >
      <div className="hof-card__inner">
        {/* ---------- Cara principal ---------- */}
        <section ref={front} className="hof-face hof-face--front" aria-hidden={flipped}>
          <div className="hof-stage">
            <svg className="hof-stage__watermark" viewBox="0 0 120 120" fill="none" aria-hidden="true">
              <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="6" />
              <path d="M14 60h30m32 0h30" stroke="currentColor" strokeWidth="6" />
              <circle cx="60" cy="60" r="14" stroke="currentColor" strokeWidth="6" />
            </svg>
            <button
              type="button"
              className="hof-sprite"
              onClick={onSprite}
              aria-label={anim ? `Reproducir animación de ${data.speciesName}` : `Ampliar sprite de ${data.speciesName}`}
            >
              {shown ? (
                <img
                  key={`${playing}-${shown}`}
                  src={shown}
                  alt={`Sprite de ${data.speciesName}${data.shiny ? ' variocolor' : ''}`}
                  data-pixelated={pixelated && !(playing && anim)}
                  loading="lazy"
                  decoding="async"
                  onError={() => {
                    if (playing && anim) setPlaying(0);
                    else onStaticError();
                  }}
                />
              ) : (
                <span className="hof-sprite__empty">{loading ? 'Cargando…' : data.speciesName}</span>
              )}
            </button>
            {data.dead && <span className="hof-ribbon">Caído</span>}
            {data.shiny && (
              <>
                <span className="hof-stage__glint hof-stage__glint--a" aria-hidden="true">
                  <SparkleDotIcon size={14} />
                </span>
                <span className="hof-stage__glint hof-stage__glint--b" aria-hidden="true">
                  <SparkleDotIcon size={11} />
                </span>
                <span className="hof-shiny">
                  <SparkleDotIcon size={12} />
                  <span>Shiny</span>
                </span>
              </>
            )}
          </div>

          <header className="hof-id">
            <div className="hof-id__top">
              <h3>
                {title}
                {g && <span className="hof-gender" aria-label={gLabel}>{g}</span>}
              </h3>
              {data.level !== null && <span className="hof-level num">NV. {data.level}</span>}
            </div>
            {showSpecies && <p className="hof-species">{showSpecies}</p>}
            <ul className="hof-types" aria-label="Tipos">
              {data.types.filter(Boolean).map((t) => (
                <li key={t} className="hof-type" style={{ ['--dot' as string]: typeSolidFor(t) }}>
                  <TypeIcon type={t!} size={14} />
                  <span>{TYPE_NAME_ES[t!] ?? t}</span>
                </li>
              ))}
            </ul>
          </header>

          <ul className="hof-medals" aria-label="Reconocimientos">
            {data.awards.length === 0 && <li className="hof-none">Sin cintas otorgadas</li>}
            {data.awards.map((a, i) => (
              <li key={a.key + i}><Medal medalKey={a.key} label={a.label} size={26} /></li>
            ))}
          </ul>

          <div className="hof-card__foot">
            {detailHref ? (
              <>
                <Link to={detailHref} className="hof-flip hof-flip--main">
                  Ver ficha HOME
                </Link>
                <button
                  type="button"
                  className="hof-flip-mini"
                  aria-pressed={flipped}
                  aria-label="Girar tarjeta para ver resumen rápido"
                  title="Girar tarjeta"
                  onClick={() => setFlipped(true)}
                >
                  <SyncIcon size={15} />
                </button>
              </>
            ) : (
              <button type="button" className="hof-flip hof-flip--main" aria-pressed={flipped} onClick={() => setFlipped(true)}>
                Ver resumen
              </button>
            )}
          </div>
          <span className="hof-foil" aria-hidden="true" />
          <span className="hof-glare" aria-hidden="true" />
        </section>

        {/* ---------- Cara posterior ---------- */}
        <section ref={back} className="hof-face hof-face--back" aria-hidden={!flipped}>
          <div className="hof-back-head">
            <h3 className="hof-back-title">{title}</h3>
            {data.level !== null && <span className="hof-level num">NV. {data.level}</span>}
          </div>

          {(data.nature || data.ability || data.heldItem) && (
            <dl className="hof-facts">
              {data.nature && (<><dt>Naturaleza</dt><dd>{data.nature}</dd></>)}
              {data.ability && (<><dt>Habilidad</dt><dd>{data.ability}</dd></>)}
              {data.heldItem && (<><dt>Objeto</dt><dd>{data.heldItem}</dd></>)}
            </dl>
          )}

          {data.stats ? (
            <table className="hof-stats">
              <caption className="hof-sr">Estadísticas</caption>
              <thead>
                <tr><th scope="col">Stat</th><th scope="col">Final</th><th scope="col">IV</th><th scope="col">EV</th></tr>
              </thead>
              <tbody>
                {STATS.map(({ key, label }) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    <td>
                      <span className="hof-bar" style={{ ['--v' as string]: Math.min(1, data.stats![key] / 300) }} />
                      <span className="hof-bar-val num">{data.stats![key]}</span>
                    </td>
                    <td className="num">{data.ivs?.[key] ?? '–'}</td>
                    <td className="num">{data.evs?.[key] ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="hof-note">Este archivo no incluye estadísticas finales.</p>
          )}

          {data.moves.length > 0 && (
            <ul className="hof-moves" aria-label="Movimientos">
              {data.moves.map((m, idx) => {
                const info = resolveMoveInfo(m, nameTables?.display ?? null, nameTables?.en ?? null);
                const mType = info.type ?? 'normal';
                const hasType = Boolean(info.type);
                const mTypeEs = info.type ? (TYPE_NAME_ES[info.type] ?? info.type) : undefined;
                return (
                  <li
                    key={`${m}-${idx}`}
                    className={hasType ? 'hof-move hof-move--typed' : 'hof-move'}
                    style={hasType ? ({ ['--move-color' as string]: typeSolidFor(mType) }) : undefined}
                    title={mTypeEs ? `${m} (${mTypeEs})` : m}
                  >
                    {hasType && (
                      <span className="hof-move__icon" aria-hidden="true">
                        <TypeIcon type={mType} size={11} framed={false} />
                      </span>
                    )}
                    <span className="hof-move__name">{m}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {data.awards.some((a) => a.note) && (
            <ul className="hof-why" aria-label="Por qué obtuvo cada reconocimiento">
              {data.awards.filter((a) => a.note).map((a, i) => (
                <li key={a.key + i}><Medal medalKey={a.key} label={a.label} size={18} /><span>{a.note}</span></li>
              ))}
            </ul>
          )}

          {data.dead && data.deathNote && (
            <p className="hof-note"><strong>Caído:</strong> {data.deathNote}</p>
          )}

          <button type="button" className="hof-flip" aria-pressed={flipped} onClick={() => setFlipped(false)}>
            Volver al frente
          </button>
        </section>
      </div>

      <dialog ref={zoom} className="hof-zoom" onClick={(e) => e.target === zoom.current && zoom.current?.close()}>
        {url && <img src={url} alt={`Sprite ampliado de ${data.speciesName}`} data-pixelated={pixelated} />}
        <form method="dialog"><button className="hof-flip" style={{ width: '100%' }}>Cerrar</button></form>
      </dialog>
    </article>
  );
}
