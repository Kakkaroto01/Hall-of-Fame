const KNOWN_TYPES = new Set([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice',
  'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug',
  'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]);

/**
 * Iconos vectoriales oficiales estilo Pokémon Escarlata/Púrpura y Pokémon HOME (18 tipos).
 * - `framed={true}`: emblema circular oficial a todo color (`/types/<tipo>.svg`).
 * - `framed={false}`: glifo blanco puro con recortes reales (`/types/glyph/<tipo>.svg`) para pastillas de movimiento.
 */
export function TypeIcon({
  type,
  size = 16,
  framed = true,
}: {
  type: string;
  size?: number;
  framed?: boolean;
}) {
  const raw = type.toLowerCase();
  const key = KNOWN_TYPES.has(raw) ? raw : 'normal';
  const src = framed ? `/types/${key}.svg` : `/types/glyph/${key}.svg`;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      className={framed ? 'type-icon-img' : 'type-glyph-img'}
      style={{ width: size, height: size, flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}
    />
  );
}
