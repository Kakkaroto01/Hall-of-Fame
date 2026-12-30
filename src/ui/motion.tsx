import { useEffect, useState, type ReactNode } from 'react';
import {
  animate,
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useReducedMotion,
} from 'motion/react';

export const HOF_EASE = [0.22, 1, 0.36, 1] as const;

/** Proveedor raíz ligero de Motion (LazyMotion + respeto automático a reduced-motion). */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}

/** Contador numérico suave (0 → value) para KPIs del Santuario y Récords. */
export function CountUp({
  value,
  suffix = '',
  duration = 0.65,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(() => (reduced ? value : 0));

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: HOF_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, duration, reduced]);

  return (
    <>
      {display}
      {suffix}
    </>
  );
}

/** Entrada suave de tarjetas coleccionables como un reparto de cartas. */
export function CardDeal({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: ReactNode;
}) {
  const delay = Math.min(index, 6) * 0.055;
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, delay, ease: HOF_EASE }}
    >
      {children}
    </m.div>
  );
}

/** Revelado ligero para bloques y secciones. */
export function Reveal({
  delay = 0,
  className,
  children,
}: {
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay, ease: HOF_EASE }}
    >
      {children}
    </m.div>
  );
}
