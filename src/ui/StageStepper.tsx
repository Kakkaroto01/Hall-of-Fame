import { useEffect, useRef } from 'react';
import { ArrowLeftIcon, ChevronRightIcon } from './Icons';

export interface StepperItem {
  key: string;
  label: string;
  badge?: string | number;
}

/**
 * Stepper horizontal deslizable de etapas con flechas ‹ › y centrado automático de la etapa activa.
 * Evita que lockes con 10+ gimnasios/dominantes ocupen varias filas verticales.
 */
export function StageStepper({
  items,
  activeKey,
  onSelect,
  ariaLabel = 'Etapas del locke',
}: {
  items: StepperItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  ariaLabel?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const activeIdx = Math.max(0, items.findIndex((it) => it.key === activeKey));

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const btn = track.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!btn) return;
    const targetLeft = btn.offsetLeft - track.clientWidth / 2 + btn.offsetWidth / 2;
    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [activeKey, items.length]);

  const step = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(items.length - 1, activeIdx + delta));
    if (items[nextIdx]) onSelect(items[nextIdx].key);
  };

  return (
    <div className="stepper">
      <button
        type="button"
        className="stepper__arrow"
        onClick={() => step(-1)}
        disabled={activeIdx <= 0}
        aria-label="Etapa anterior"
      >
        <ArrowLeftIcon size={15} />
      </button>

      <div className="stepper__viewport">
        <div className="stepper__track" ref={trackRef} role="tablist" aria-label={ariaLabel}>
          {items.map((it, i) => {
            const active = it.key === activeKey;
            return (
              <button
                key={it.key}
                type="button"
                role="tab"
                aria-selected={active}
                className="stepper__pill"
                data-active={active}
                data-past={i < activeIdx}
                onClick={() => onSelect(it.key)}
              >
                <span className="stepper__idx num">{i + 1}</span>
                <span>{it.label}</span>
                {it.badge !== undefined && <span className="stepper__badge num">{it.badge}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className="stepper__arrow"
        onClick={() => step(1)}
        disabled={activeIdx >= items.length - 1}
        aria-label="Etapa siguiente"
      >
        <ChevronRightIcon size={15} />
      </button>
    </div>
  );
}
