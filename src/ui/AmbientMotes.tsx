import type { CSSProperties } from 'react';

interface MoteSpec {
  x: string;
  s: string;
  d: string;
  delay: string;
  drift: string;
  op: number;
  teal?: boolean;
}

const DEFAULT_MOTES: MoteSpec[] = [
  { x: '8%', s: '4px', d: '9.5s', delay: '-1.2s', drift: '18px', op: 0.7 },
  { x: '22%', s: '3px', d: '11s', delay: '-4.8s', drift: '-14px', op: 0.52, teal: true },
  { x: '37%', s: '5px', d: '10.2s', delay: '-2.6s', drift: '22px', op: 0.65 },
  { x: '51%', s: '3px', d: '8.8s', delay: '-6.1s', drift: '-18px', op: 0.58 },
  { x: '66%', s: '4px', d: '12s', delay: '-3.4s', drift: '16px', op: 0.68, teal: true },
  { x: '79%', s: '5px', d: '9.8s', delay: '-7.5s', drift: '-20px', op: 0.74 },
  { x: '91%', s: '3px', d: '10.8s', delay: '-0.9s', drift: '12px', op: 0.5 },
];

/** Partículas doradas y menta flotantes ligeras (100 % CSS GPU, sin JS en bucle). */
export function AmbientMotes({ count = 7 }: { count?: number }) {
  const shown = DEFAULT_MOTES.slice(0, Math.min(count, DEFAULT_MOTES.length));
  return (
    <div className="hof-motes" aria-hidden="true">
      {shown.map((m, i) => (
        <span
          key={i}
          className={m.teal ? 'hof-mote hof-mote--teal' : 'hof-mote'}
          style={
            {
              '--x': m.x,
              '--s': m.s,
              '--d': m.d,
              '--delay': m.delay,
              '--drift': m.drift,
              '--op': String(m.op),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
