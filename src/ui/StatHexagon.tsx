import { useMemo, useState } from 'react';
import type { StatBlock } from '../import/types';
import { ivJudgeLabel, natureModifiers, overallJudgeVerdict } from '../domain/natures';

export type HexMode = 'stats' | 'ivs' | 'evs';

interface VertexSpec {
  key: keyof StatBlock;
  label: string;
  angleDeg: number;
  anchor: 'middle' | 'start' | 'end';
  dyOffset: number;
}

/** Vértices en el orden exacto de Pokémon HOME: PS arriba, luego sentido horario. */
const VERTICES: VertexSpec[] = [
  { key: 'hp', label: 'PS', angleDeg: -90, anchor: 'middle', dyOffset: -12 },
  { key: 'atk', label: 'Ataque', angleDeg: -30, anchor: 'start', dyOffset: -4 },
  { key: 'def', label: 'Defensa', angleDeg: 30, anchor: 'start', dyOffset: 6 },
  { key: 'spe', label: 'Velocidad', angleDeg: 90, anchor: 'middle', dyOffset: 16 },
  { key: 'spd', label: 'Def. Esp.', angleDeg: 150, anchor: 'end', dyOffset: 6 },
  { key: 'spa', label: 'At. Esp.', angleDeg: 210, anchor: 'end', dyOffset: -4 },
];

const CX = 180;
const CY = 154;
const RADIUS = 86;

function polarPoint(angleDeg: number, r: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [CX + Math.cos(rad) * r, CY + Math.sin(rad) * r];
}

function polygonPath(radii: number[]): string {
  return VERTICES.map((v, i) => {
    const [x, y] = polarPoint(v.angleDeg, radii[i]);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

export function StatHexagon({
  stats,
  ivs,
  evs,
  nature,
  compareStats,
  compareIvs,
  compareEvs,
  activeLabel,
  compareLabel,
}: {
  stats: StatBlock | null;
  ivs: StatBlock | null;
  evs: StatBlock | null;
  nature?: string | null;
  compareStats?: StatBlock | null;
  compareIvs?: StatBlock | null;
  compareEvs?: StatBlock | null;
  activeLabel?: string;
  compareLabel?: string;
}) {
  const initialMode: HexMode = stats ? 'stats' : ivs ? 'ivs' : 'evs';
  const [mode, setMode] = useState<HexMode>(initialMode);
  const nat = useMemo(() => natureModifiers(nature), [nature]);

  const activeBlock = mode === 'stats' ? stats : mode === 'ivs' ? ivs : evs;
  const compareBlock = mode === 'stats' ? compareStats : mode === 'ivs' ? compareIvs : compareEvs;

  const maxScale = useMemo(() => {
    if (mode === 'ivs') return 31;
    if (mode === 'evs') return 252;
    const vals = [
      ...(stats ? Object.values(stats).map((v) => Number(v) || 0) : []),
      ...(compareStats ? Object.values(compareStats).map((v) => Number(v) || 0) : []),
    ];
    if (vals.length === 0) return 150;
    return Math.max(80, Math.ceil(Math.max(...vals, 1) * 1.12));
  }, [mode, stats, compareStats]);

  const toRadii = (block?: StatBlock | null) => {
    if (!block) return VERTICES.map(() => 6);
    return VERTICES.map((v) => {
      const val = Math.max(0, Number(block[v.key]) || 0);
      const ratio = Math.min(1, val / maxScale);
      return Math.max(6, ratio * RADIUS);
    });
  };

  const radii = useMemo(() => toRadii(activeBlock), [activeBlock, maxScale]);
  const compareRadii = useMemo(() => toRadii(compareBlock), [compareBlock, maxScale]);

  const evTotal = evs ? VERTICES.reduce((acc, v) => acc + (Number(evs[v.key]) || 0), 0) : null;
  const fillClass =
    mode === 'ivs' ? 'hex-radar__poly--ivs' : mode === 'evs' ? 'hex-radar__poly--evs' : 'hex-radar__poly--stats';

  return (
    <div className="hex-card">
      <div className="hex-card__head">
        <span className="hex-card__title">
          {mode === 'stats' ? 'Estadísticas' : mode === 'ivs' ? 'Juez (IVs)' : 'Esfuerzo (EVs)'}
        </span>
        <div className="seg" role="tablist" aria-label="Cambiar gráfico hexagonal">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'stats'}
            onClick={() => setMode('stats')}
          >
            Stats
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ivs'}
            onClick={() => setMode('ivs')}
          >
            IVs
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'evs'}
            onClick={() => setMode('evs')}
          >
            EVs
          </button>
        </div>
      </div>

      {compareBlock && (
        <div className="hex-legend" aria-label="Leyenda de comparación">
          <span className="hex-legend__item">
            <span className="hex-legend__swatch hex-legend__swatch--active" data-mode={mode} />
            <span>{activeLabel ?? 'Etapa actual'}</span>
          </span>
          <span className="hex-legend__item">
            <span className="hex-legend__swatch hex-legend__swatch--compare" />
            <span>{compareLabel ?? 'Comparación'}</span>
          </span>
        </div>
      )}

      <div className="hex-radar">
        <svg viewBox="0 0 360 314" className="hex-radar__svg" role="img" aria-label={`Hexágono de ${mode}`}>
          {[1, 0.66, 0.33].map((scale) => (
            <polygon
              key={scale}
              points={polygonPath(VERTICES.map(() => RADIUS * scale))}
              className={scale === 1 ? 'hex-radar__outer' : 'hex-radar__ring'}
            />
          ))}

          {VERTICES.map((v) => {
            const [x, y] = polarPoint(v.angleDeg, RADIUS);
            return <line key={v.key} x1={CX} y1={CY} x2={x} y2={y} className="hex-radar__axis" />;
          })}

          {compareBlock && (
            <polygon points={polygonPath(compareRadii)} className="hex-radar__poly hex-radar__poly--compare" />
          )}

          {activeBlock && (
            <polygon points={polygonPath(radii)} className={`hex-radar__poly ${fillClass}`} />
          )}

          {VERTICES.map((v) => {
            const [lx, ly] = polarPoint(v.angleDeg, RADIUS + 18);
            const rawVal = activeBlock ? Number(activeBlock[v.key]) : null;
            const cmpVal = compareBlock ? Number(compareBlock[v.key]) : null;
            const delta = rawVal !== null && cmpVal !== null ? rawVal - cmpVal : null;
            const isUp = nat?.up === v.key;
            const isDown = nat?.down === v.key;
            const labelClass = isUp
              ? 'hex-radar__label hex-radar__label--up'
              : isDown
                ? 'hex-radar__label hex-radar__label--down'
                : 'hex-radar__label';

            const subText =
              rawVal === null
                ? '—'
                : mode === 'ivs'
                  ? `${ivJudgeLabel(rawVal)} (${rawVal})`
                  : delta !== null && delta !== 0
                    ? `${rawVal} (${delta > 0 ? `+${delta}` : delta})`
                    : String(rawVal);

            return (
              <g key={v.key}>
                <text x={lx} y={ly + v.dyOffset} textAnchor={v.anchor} className={labelClass}>
                  {v.label}
                  {isUp ? ' ▲' : isDown ? ' ▼' : ''}
                </text>
                <text x={lx} y={ly + v.dyOffset + 15} textAnchor={v.anchor} className="hex-radar__val">
                  {subText}
                </text>
              </g>
            );
          })}
        </svg>

        {!activeBlock && (
          <p className="muted small" style={{ textAlign: 'center', marginTop: -6 }}>
            Esta ficha no incluye bloque de {mode.toUpperCase()}.
          </p>
        )}
      </div>

      {mode === 'ivs' && ivs && (
        <div className="hex-card__verdict hex-card__verdict--ivs">
          {overallJudgeVerdict(ivs)}
        </div>
      )}
      {mode === 'evs' && evTotal !== null && (
        <div className="hex-card__verdict hex-card__verdict--evs">
          Total EVs: {evTotal} / 510
        </div>
      )}
      {mode === 'stats' && nat && (
        <div className="hex-card__verdict">
          Naturaleza <strong>{nat.nameEs}</strong>
          {nat.up && nat.down
            ? ` (▲ ${VERTICES.find((v) => v.key === nat.up)?.label} / ▼ ${VERTICES.find((v) => v.key === nat.down)?.label})`
            : ' (Neutra)'}
        </div>
      )}
    </div>
  );
}
