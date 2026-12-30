import { useEffect, useState } from 'react';

/**
 * Devuelve la primera URL de la lista junto con un manejador `onError` para avanzar
 * al siguiente candidato sin bloquear ni saturar la red con precargas paralelas.
 */
export function useSprite(
  candidates: string[],
  override?: string | null,
): { url: string | null; loading: boolean; onError: () => void } {
  const key = candidates.join('|');
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [key, override]);

  if (override) {
    return {
      url: override,
      loading: false,
      onError: () => {},
    };
  }

  const url = candidates[idx] ?? null;
  return {
    url,
    loading: false,
    onError: () => setIdx((prev) => (prev + 1 <= candidates.length ? prev + 1 : prev)),
  };
}
