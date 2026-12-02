import { createElement, useCallback, useEffect, useState } from 'react';
import { MonitorIcon, MoonIcon, SunIcon } from './Icons';

export type ThemePref = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'hof:theme';
const VALID_PREFS = new Set<ThemePref>(['system', 'light', 'dark']);

function readStoredPref(): ThemePref {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && VALID_PREFS.has(raw as ThemePref)) return raw as ThemePref;
  } catch {
    // Almacenamiento no disponible
  }
  return 'system';
}

function resolveTheme(pref: ThemePref): 'light' | 'dark' {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function applyTheme(pref: ThemePref): 'light' | 'dark' {
  const resolved = resolveTheme(pref);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }
  return resolved;
}

/** Inicializa el tema antes del primer render para evitar parpadeos. */
export function initTheme(): void {
  applyTheme(readStoredPref());
}

/** Hook para leer y cambiar la preferencia visual (Claro / Oscuro / Sistema). */
export function useTheme() {
  const [pref, setPrefState] = useState<ThemePref>(() => readStoredPref());
  const [resolved, setResolved] = useState<'light' | 'dark'>(() => applyTheme(readStoredPref()));

  const setPref = useCallback((next: ThemePref) => {
    setPrefState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignorar si localStorage falla
    }
    setResolved(applyTheme(next));
    window.dispatchEvent(new CustomEvent('hof:theme-change', { detail: next }));
  }, []);

  useEffect(() => {
    setResolved(applyTheme(pref));
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMq = () => {
      if (pref === 'system') setResolved(applyTheme('system'));
    };
    const onCustom = (e: Event) => {
      const next = (e as CustomEvent<ThemePref>).detail;
      if (next && next !== pref) {
        setPrefState(next);
        setResolved(applyTheme(next));
      }
    };
    mq?.addEventListener?.('change', onMq);
    window.addEventListener('hof:theme-change', onCustom);
    return () => {
      mq?.removeEventListener?.('change', onMq);
      window.removeEventListener('hof:theme-change', onCustom);
    };
  }, [pref]);

  return { pref, resolved, setPref };
}

const OPTIONS: { id: ThemePref; label: string; Icon: typeof SunIcon }[] = [
  { id: 'light', label: 'Claro', Icon: SunIcon },
  { id: 'dark', label: 'Oscuro', Icon: MoonIcon },
  { id: 'system', label: 'Sistema', Icon: MonitorIcon },
];

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { pref, setPref } = useTheme();
  return createElement(
    'div',
    { className: 'theme-toggle', role: 'group', 'aria-label': 'Tema visual' },
    OPTIONS.map(({ id, label, Icon }) =>
      createElement(
        'button',
        {
          key: id,
          type: 'button',
          className: 'theme-toggle__btn',
          'aria-pressed': pref === id,
          title: `Tema ${label.toLowerCase()}`,
          onClick: () => setPref(id),
        },
        createElement(Icon, { size: 15 }),
        !compact ? createElement('span', null, label) : null,
      ),
    ),
  );
}
