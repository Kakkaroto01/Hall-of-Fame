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

/** Color vivo del tipo para badges, puntos e indicadores de barra. */
export const TYPE_SOLID: Record<string, string> = {
  normal: '#8a8572', fire: '#e45c2c', water: '#2f7be5', electric: '#d99b10', grass: '#359c44',
  ice: '#22a2af', fighting: '#c94038', poison: '#9947b5', ground: '#c28b36', flying: '#667ee0',
  psychic: '#e04882', bug: '#7da11d', rock: '#a68d3e', ghost: '#6d57a8', dragon: '#545ce0',
  dark: '#63534c', steel: '#697e92', fairy: '#d65f97',
};

export const TYPE_NAME_ES: Record<string, string> = {
  normal: 'Normal', fire: 'Fuego', water: 'Agua', electric: 'Eléctrico', grass: 'Planta',
  ice: 'Hielo', fighting: 'Lucha', poison: 'Veneno', ground: 'Tierra', flying: 'Volador',
  psychic: 'Psíquico', bug: 'Bicho', rock: 'Roca', ghost: 'Fantasma', dragon: 'Dragón',
  dark: 'Siniestro', steel: 'Acero', fairy: 'Hada',
};

export const pastelFor = (type?: string | null) => TYPE_PASTEL[type ?? ''] ?? TYPE_PASTEL.normal;
export const darkTintFor = (type?: string | null) => TYPE_DARK_TINT[type ?? ''] ?? TYPE_DARK_TINT.normal;
export const typeSolidFor = (type?: string | null) => TYPE_SOLID[type ?? ''] ?? TYPE_SOLID.normal;
