/**
 * Resolución de sprites. Los de especies y formas oficiales se derivan por regla desde el
 * repositorio PokeAPI/sprites (no hay una fila por sprite en la base de datos); la tabla
 * `sprite_asset` queda para sprites propios de fangames y para elecciones del usuario.
 * Prioridad: sprite_asset elegido por el usuario > candidatos de aquí, en orden, hasta que uno cargue.
 */
export type SpriteSet =
  | 'red-blue' | 'yellow' | 'gold' | 'silver' | 'crystal'
  | 'ruby-sapphire' | 'emerald' | 'firered-leafgreen'
  | 'diamond-pearl' | 'platinum' | 'heartgold-soulsilver'
  | 'black-white' | 'x-y' | 'home';

/** Raw de GitHub está verificado; en producción conviene un CDN o alojarlos tú (VITE_SPRITE_BASE). */
export const DEFAULT_SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

const SET_FOLDER: Record<Exclude<SpriteSet, 'home'>, [string, number, boolean]> = {
  // [carpeta de generación, nº máximo de especie con sprite, tiene versión shiny]
  'red-blue': ['generation-i', 151, false],
  yellow: ['generation-i', 151, false],
  gold: ['generation-ii', 251, true],
  silver: ['generation-ii', 251, true],
  crystal: ['generation-ii', 251, true],
  'ruby-sapphire': ['generation-iii', 386, true],
  emerald: ['generation-iii', 386, true],
  'firered-leafgreen': ['generation-iii', 386, true],
  'diamond-pearl': ['generation-iv', 493, true],
  platinum: ['generation-iv', 493, true],
  'heartgold-soulsilver': ['generation-iv', 493, true],
  'black-white': ['generation-v', 649, true],
  'x-y': ['generation-vi', 721, true],
};

export interface SpriteQuery {
  /** `form.pokeapi_id` (los ids > 10000 son formas alternativas) */
  pokeapiId: number;
  set: SpriteSet;
  shiny: boolean;
  base?: string;
}

/** URLs a probar en orden; la interfaz usa la primera que cargue (onError → siguiente). */
export function spriteCandidates(q: SpriteQuery): string[] {
  const id = q.pokeapiId;
  if (!id || id <= 0) return [];
  const base = q.base ?? DEFAULT_SPRITE_BASE;
  const shiny = q.shiny ? 'shiny/' : '';
  const urls: string[] = [];

  if (q.set !== 'home') {
    const [folder, max, hasShiny] = SET_FOLDER[q.set];
    if (id <= max && (!q.shiny || hasShiny)) urls.push(`${base}/versions/${folder}/${q.set}/${shiny}${id}.png`);
  }
  // Gen 6 en 3D como alternativa para juegos antiguos sin ese sprite (solo especies ≤ 721)
  if (q.set !== 'x-y' && q.set !== 'home' && id <= 721) urls.push(`${base}/versions/generation-vi/x-y/${shiny}${id}.png`);
  urls.push(`${base}/other/home/${shiny}${id}.png`);
  urls.push(`${base}/${shiny}${id}.png`);
  return [...new Set(urls)];
}

/** Sprite animado según generación del juego (Gen 5 DS animado o modelos 3D animados de Showdown para 3DS/Switch). */
export function animatedUrl(
  q: Pick<SpriteQuery, 'pokeapiId' | 'shiny' | 'base'> & { generation?: number | null; set?: SpriteSet },
): string | null {
  if (!q.pokeapiId || q.pokeapiId <= 0) return null;
  const base = q.base ?? DEFAULT_SPRITE_BASE;
  const shiny = q.shiny ? 'shiny/' : '';
  const isModern3D =
    (q.generation != null && q.generation >= 6) ||
    q.set === 'home' ||
    q.set === 'x-y' ||
    q.pokeapiId > 649;

  if (isModern3D) {
    return `${base}/other/showdown/${shiny}${q.pokeapiId}.gif`;
  }
  if (q.pokeapiId <= 649) {
    return `${base}/versions/generation-v/black-white/animated/${shiny}${q.pokeapiId}.gif`;
  }
  return null;
}

/**
 * Candidatos de presentación para el Hall of Fame según la generación del juego:
 * - Gen 1–4: sprite oficial de su generación (pixel art).
 * - Gen 5 (DS): sprite animado pixel art de Negro/Blanco.
 * - Gen 6–9 (3DS / Switch): modelo 3D animado (Showdown GIF + fallback HOME 3D).
 */
export function hallAnimatedCandidates(q: {
  pokeapiId: number;
  set: SpriteSet;
  generation?: number | null;
  shiny: boolean;
  base?: string;
}): { urls: string[]; pixelated: boolean; styleLabel: string } {
  const id = q.pokeapiId;
  if (!id || id <= 0) return { urls: [], pixelated: false, styleLabel: 'Sin modelo' };
  const base = q.base ?? DEFAULT_SPRITE_BASE;
  const shiny = q.shiny ? 'shiny/' : '';
  const gen = q.generation ?? (q.set === 'black-white' ? 5 : q.set === 'x-y' ? 6 : q.set === 'home' ? 7 : null);

  if ((gen != null && gen >= 6) || q.set === 'home' || q.set === 'x-y') {
    return {
      urls: [
        `${base}/other/showdown/${shiny}${id}.gif`,
        `${base}/other/home/${shiny}${id}.png`,
        `${base}/other/official-artwork/${shiny}${id}.png`,
        `${base}/${shiny}${id}.png`,
      ],
      pixelated: false,
      styleLabel: gen ? `Gen ${gen} · Modelo 3D animado` : 'Modelo 3D animado',
    };
  }

  if (gen === 5 || q.set === 'black-white') {
    const urls: string[] = [];
    if (id <= 649) {
      urls.push(`${base}/versions/generation-v/black-white/animated/${shiny}${id}.gif`);
      urls.push(`${base}/versions/generation-v/black-white/${shiny}${id}.png`);
    }
    urls.push(`${base}/other/showdown/${shiny}${id}.gif`);
    urls.push(`${base}/other/home/${shiny}${id}.png`);
    urls.push(`${base}/${shiny}${id}.png`);
    return {
      urls: [...new Set(urls)],
      pixelated: id <= 649,
      styleLabel: 'Gen 5 (DS) · Sprite animado',
    };
  }

  const retroSet = spriteCandidates({ pokeapiId: id, set: q.set, shiny: q.shiny, base });
  const animatedRetro = id <= 649 ? `${base}/versions/generation-v/black-white/animated/${shiny}${id}.gif` : null;
  const urls = [...new Set([...(retroSet.length ? retroSet : []), ...(animatedRetro ? [animatedRetro] : [])])];
  return {
    urls,
    pixelated: true,
    styleLabel: gen ? `Gen ${gen} · Sprite retro` : 'Sprite clásico',
  };
}

/** Carga la primera URL válida (solo navegador). Devuelve null si ninguna carga. */
export function firstLoadable(urls: string[], timeoutMs = 8000): Promise<string | null> {
  return urls.reduce<Promise<string | null>>(async (prev, url) => {
    const found = await prev;
    if (found) return found;
    return new Promise((resolve) => {
      const img = new Image();
      const t = setTimeout(() => resolve(null), timeoutMs);
      img.onload = () => { clearTimeout(t); resolve(url); };
      img.onerror = () => { clearTimeout(t); resolve(null); };
      img.src = url;
    });
  }, Promise.resolve(null));
}
