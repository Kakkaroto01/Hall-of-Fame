import { useId } from 'react';

type RibbonShape = 'hex' | 'star' | 'shield' | 'diamond' | 'crown' | 'circle';

interface RibbonSpec {
  shape: RibbonShape;
  gradA: string;
  gradB: string;
  rim: string;
  ribbonA: string;
  ribbonB: string;
  label: string;
  glyph: 'pokeball' | 'spark' | 'laurel' | 'crown' | 'bolt' | 'cross' | 'double';
}

const OUTER_PATH: Record<RibbonShape, string> = {
  hex: 'M12 1.8 L20.4 6.6 L20.4 16.4 L12 21.2 L3.6 16.4 L3.6 6.6 Z',
  star: 'M12 1.8 L14.8 7.8 L21.4 8.7 L16.6 13.3 L17.8 19.9 L12 16.7 L6.2 19.9 L7.4 13.3 L2.6 8.7 L9.2 7.8 Z',
  shield: 'M12 1.8 L20 5 L19.4 12.6 C18.8 16.8 15.8 19.7 12 21.4 C8.2 19.7 5.2 16.8 4.6 12.6 L4 5 Z',
  diamond: 'M12 1.8 L21.2 11.5 L12 21.2 L2.8 11.5 Z',
  crown: 'M3.2 18.2 L4.4 7.2 L8.8 11.4 L12 4.6 L15.2 11.4 L19.6 7.2 L20.8 18.2 Z',
  circle: 'M12 2.2 A9.4 9.4 0 1 1 11.99 2.2 Z',
};

/**
 * Insignias y cintas metálicas esmaltadas inspiradas en las Cintas oficiales de la Liga Pokémon:
 * cada categoría combina silueta, gradiente metálico y glifo propio (accesible sin depender solo del color).
 */
export const MEDALS: Record<string, { shape: RibbonShape; fill: string; label: string }> = {
  league_team:     { shape: 'hex',     fill: '#0f9d8a', label: 'Equipo de la Liga' },
  locke_god:       { shape: 'star',    fill: '#d99a12', label: 'Dios del Locke' },
  historic:        { shape: 'shield',  fill: '#b56c3a', label: 'Pokémon histórico' },
  league_mvp:      { shape: 'crown',   fill: '#7e4cc9', label: 'MVP de la Liga' },
  game_mvp:        { shape: 'diamond', fill: '#2570db', label: 'MVP del juego' },
  battle_mvp:      { shape: 'circle',  fill: '#c93644', label: 'MVP de combate' },
  series_mvp:      { shape: 'crown',   fill: '#d4951c', label: 'MVP de la serie' },
  dualocke_legend: { shape: 'shield',  fill: '#6c3fa8', label: 'Leyenda de Dualocke' },
};

const RIBBON_SPECS: Record<string, RibbonSpec> = {
  league_team: {
    shape: 'hex',
    gradA: '#3de0c9',
    gradB: '#087568',
    rim: '#e6fffb',
    ribbonA: '#f5d27a',
    ribbonB: '#c48617',
    label: 'Equipo de la Liga',
    glyph: 'pokeball',
  },
  locke_god: {
    shape: 'star',
    gradA: '#ffe594',
    gradB: '#c7830b',
    rim: '#fff9e1',
    ribbonA: '#d99a12',
    ribbonB: '#7a4b03',
    label: 'Dios del Locke',
    glyph: 'spark',
  },
  historic: {
    shape: 'shield',
    gradA: '#e3a574',
    gradB: '#8e4d23',
    rim: '#fff2e6',
    ribbonA: '#b56c3a',
    ribbonB: '#6d3917',
    label: 'Pokémon histórico',
    glyph: 'laurel',
  },
  league_mvp: {
    shape: 'crown',
    gradA: '#c4a1ff',
    gradB: '#5c2ea3',
    rim: '#f5ecff',
    ribbonA: '#f5d27a',
    ribbonB: '#b97b14',
    label: 'MVP de la Liga',
    glyph: 'crown',
  },
  game_mvp: {
    shape: 'diamond',
    gradA: '#6eb2ff',
    gradB: '#184ea8',
    rim: '#e8f4ff',
    ribbonA: '#2570db',
    ribbonB: '#10346f',
    label: 'MVP del juego',
    glyph: 'bolt',
  },
  battle_mvp: {
    shape: 'circle',
    gradA: '#ff7b86',
    gradB: '#9e1c2b',
    rim: '#ffe9eb',
    ribbonA: '#c93644',
    ribbonB: '#73111c',
    label: 'MVP de combate',
    glyph: 'cross',
  },
  series_mvp: {
    shape: 'crown',
    gradA: '#ffe38d',
    gradB: '#b8760e',
    rim: '#fff9e0',
    ribbonA: '#e5aa2d',
    ribbonB: '#8c5607',
    label: 'MVP de la serie',
    glyph: 'crown',
  },
  dualocke_legend: {
    shape: 'shield',
    gradA: '#c79dff',
    gradB: '#4e2782',
    rim: '#f5eeff',
    ribbonA: '#f5d27a',
    ribbonB: '#a86d10',
    label: 'Leyenda de Dualocke',
    glyph: 'double',
  },
};

function InnerGlyph({ glyph }: { glyph: RibbonSpec['glyph'] }) {
  switch (glyph) {
    case 'pokeball':
      return (
        <g fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth="1.25">
          <circle cx="12" cy="11.5" r="3.4" />
          <path d="M8.6 11.5h2.1m2.6 0h2.1" />
          <circle cx="12" cy="11.5" r="1" fill="#ffffff" stroke="none" />
        </g>
      );
    case 'spark':
      return (
        <path
          d="M12 7.2l1.2 3.1 3.1 1.2-3.1 1.2-1.2 3.1-1.2-3.1-3.1-1.2 3.1-1.2z"
          fill="#fffdf0"
        />
      );
    case 'laurel':
      return (
        <g fill="none" stroke="#fff8ef" strokeWidth="1.3" strokeLinecap="round">
          <path d="M9 14.2c-.8-1.4-.6-3.4.5-4.7" />
          <path d="M15 14.2c.8-1.4.6-3.4-.5-4.7" />
          <circle cx="12" cy="11.2" r="1.4" fill="#fff8ef" stroke="none" />
        </g>
      );
    case 'crown':
      return <circle cx="12" cy="13.5" r="1.65" fill="#fffef5" />;
    case 'bolt':
      return (
        <path d="M12.8 7.5 9.6 12h2.4l-.8 4 3.4-4.7h-2.4z" fill="#fff" />
      );
    case 'cross':
      return (
        <g stroke="#fff" strokeWidth="1.45" strokeLinecap="round">
          <path d="M9.4 9l5.2 5.2M14.6 9l-5.2 5.2" />
        </g>
      );
    case 'double':
      return (
        <g fill="none" stroke="#fff8ff" strokeWidth="1.35">
          <circle cx="10.4" cy="11.4" r="2.1" />
          <circle cx="13.6" cy="11.4" r="2.1" />
        </g>
      );
  }
}

export function Medal({ medalKey, label, size = 28 }: { medalKey: string; label?: string; size?: number }) {
  const uid = useId().replace(/:/g, '');
  const spec = RIBBON_SPECS[medalKey] ?? {
    shape: 'circle' as RibbonShape,
    gradA: '#94a3b8',
    gradB: '#475569',
    rim: '#f1f5f9',
    ribbonA: '#64748b',
    ribbonB: '#334155',
    label: label ?? 'Reconocimiento',
    glyph: 'spark' as const,
  };
  const text = label ?? spec.label;
  const gId = `hof-m-${uid}`;
  const rId = `hof-r-${uid}`;
  const sId = `hof-s-${uid}`;
  const showTails = spec.shape !== 'crown';

  return (
    <svg className="hof-medal" width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={text}>
      <title>{text}</title>
      <defs>
        <linearGradient id={gId} x1="0" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={spec.gradA} />
          <stop offset="100%" stopColor={spec.gradB} />
        </linearGradient>
        <linearGradient id={rId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={spec.ribbonA} />
          <stop offset="100%" stopColor={spec.ribbonB} />
        </linearGradient>
        <linearGradient id={sId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.52)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      {showTails && (
        <g transform="translate(0, 1.4)" opacity="0.92">
          <path d="M8.5 16.5 L6.2 22 L9.4 20.4 L11.2 22.2 L12 17.6 Z" fill={`url(#${rId})`} />
          <path d="M15.5 16.5 L17.8 22 L14.6 20.4 L12.8 22.2 L12 17.6 Z" fill={`url(#${rId})`} />
        </g>
      )}

      <g transform={showTails ? 'translate(0, -0.8) scale(0.92)' : 'translate(0, 0.5)'} style={{ transformOrigin: '12px 11px' }}>
        <path
          d={OUTER_PATH[spec.shape]}
          fill={`url(#${gId})`}
          stroke={spec.rim}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d={OUTER_PATH[spec.shape]}
          fill={`url(#${sId})`}
          transform="scale(0.84)"
          style={{ transformOrigin: '12px 11px' }}
        />
        <InnerGlyph glyph={spec.glyph} />
      </g>
    </svg>
  );
}
