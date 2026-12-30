/** Pastel de cada tipo para el fondo de la tarjeta en modo claro. */
export const TYPE_PASTEL: Record<string, string> = {
  normal: '#e6e3d8', fire: '#ffd9c7', water: '#cfe3ff', electric: '#fff1b8', grass: '#d4efc9',
  ice: '#d3f1f3', fighting: '#f2cfcb', poison: '#e6d0ee', ground: '#efe0c3', flying: '#dde3fa',
  psychic: '#fbd1e1', bug: '#e2eebe', rock: '#e8e0c8', ghost: '#d9d3ea', dragon: '#d1d6f7',
  dark: '#d6d0cc', steel: '#dde3e8', fairy: '#fbdbe9',
};

/** Fondo calibrado para modo oscuro (vitrina elegante sin perder identidad del tipo). */
export const TYPE_DARK_TINT: Record<string, string> = {
  normal: '#2d2d29', fire: '#3d241b', water: '#1b2c45', electric: '#3b3316', grass: '#1b3622',
  ice: '#18363a', fighting: '#3d201f', poison: '#34203c', ground: '#372b1a', flying: '#232944',
  psychic: '#3d1e2d', bug: '#293418', rock: '#342e1d', ghost: '#28223b', dragon: '#222645',
  dark: '#2a2626', steel: '#252d36', fairy: '#3b2030',
};

/** Color vivo oficial estilo Escarlata/Púrpura y Pokémon HOME (sincronizado con /types/*.svg). */
export const TYPE_SOLID: Record<string, string> = {
  normal: '#828282', fire: '#e4613e', water: '#3099e1', electric: '#dfbc28', grass: '#439837',
  ice: '#47c8c8', fighting: '#e49021', poison: '#9354cb', ground: '#a4733c', flying: '#74aad0',
  psychic: '#e96c8c', bug: '#9f9f28', rock: '#a9a481', ghost: '#6f4570', dragon: '#576fbc',
  dark: '#4f4747', steel: '#74b0cb', fairy: '#e18ce1',
};

export const TYPE_NAME_ES: Record<string, string> = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Eléctrico', grass: 'Planta',
  ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador',
  psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón',
  dark: 'Siniestro', steel: 'Acero', fairy: 'Hada',
};

/** Tipos cuyo color oficial claro ofrece mejor legibilidad con tinta oscura sobre pastillas sólidas. */
const LIGHT_TYPES = new Set(['electric', 'ice', 'rock', 'fairy', 'steel', 'flying', 'fighting', 'bug']);

export const pastelFor = (type?: string | null) => TYPE_PASTEL[type ?? ''] ?? TYPE_PASTEL.normal;
export const darkTintFor = (type?: string | null) => TYPE_DARK_TINT[type ?? ''] ?? TYPE_DARK_TINT.normal;
export const typeSolidFor = (type?: string | null) => TYPE_SOLID[type ?? ''] ?? TYPE_SOLID.normal;
export const isLightType = (type?: string | null) => LIGHT_TYPES.has((type ?? '').toLowerCase());
