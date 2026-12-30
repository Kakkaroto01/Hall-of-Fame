import { useCallback, useEffect, useRef, useState } from 'react';

export const REPLAY_DOORS_EVENT = 'hof:replay-doors';

export function triggerHallDoorsReplay(): void {
  window.dispatchEvent(new CustomEvent(REPLAY_DOORS_EVENT));
}

/**
 * Animación ceremonial de entrada: dos grandes puertas monumentales de obsidiana acanalada
 * con filigrana Art-Deco y sello metálico de Campeón se desbloquean y se abren lateralmente.
 */
export function HallDoors() {
  const [visible, setVisible] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });
  const [forced, setForced] = useState(false);
  const [runId, setRunId] = useState(1);
  const openedAtRef = useRef<number>(Date.now());

  const dismiss = useCallback(() => {
    setVisible(false);
  }, []);

  useEffect(() => {
    const onReplay = () => {
      openedAtRef.current = Date.now();
      setForced(true);
      setRunId((n) => n + 1);
      setVisible(true);
    };
    window.addEventListener(REPLAY_DOORS_EVENT, onReplay);
    return () => window.removeEventListener(REPLAY_DOORS_EVENT, onReplay);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const doneTimer = window.setTimeout(() => setVisible(false), 2450);
    const onKey = (e: KeyboardEvent) => {
      if (Date.now() - openedAtRef.current < 220) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, runId]);

  if (!visible) return null;

  return (
    <div
      key={runId}
      className="hof-doors"
      data-forced={forced}
      role="presentation"
      onClick={dismiss}
    >
      <div className="hof-doors__beam" aria-hidden="true" />
      <div className="hof-doors__leaf hof-doors__leaf--left" aria-hidden="true">
        <div className="hof-doors__trim" />
        <div className="hof-doors__crest hof-doors__crest--left" />
      </div>
      <div className="hof-doors__leaf hof-doors__leaf--right" aria-hidden="true">
        <div className="hof-doors__trim" />
        <div className="hof-doors__crest hof-doors__crest--right" />
      </div>
      <div className="hof-doors__seal" aria-hidden="true">
        <span className="hof-doors__medal">
          <img src="/art/door-crest.jpg" alt="" />
        </span>
        <span className="hof-doors__label">Hall of Fame</span>
      </div>
      <button
        type="button"
        className="hof-doors__skip"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
      >
        Saltar
      </button>
    </div>
  );
}
