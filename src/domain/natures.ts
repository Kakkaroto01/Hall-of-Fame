import type { StatBlock } from '../import/types';

export interface NatureInfo {
  nameEn: string;
  nameEs: string;
  up: keyof StatBlock | null;
  down: keyof StatBlock | null;
}

export const NATURES: NatureInfo[] = [
  { nameEn: 'Hardy', nameEs: 'Fuerte', up: null, down: null },
  { nameEn: 'Lonely', nameEs: 'Huraña', up: 'atk', down: 'def' },
  { nameEn: 'Brave', nameEs: 'Audaz', up: 'atk', down: 'spe' },
  { nameEn: 'Adamant', nameEs: 'Firme', up: 'atk', down: 'spa' },
  { nameEn: 'Naughty', nameEs: 'Pícara', up: 'atk', down: 'spd' },
  { nameEn: 'Bold', nameEs: 'Osada', up: 'def', down: 'atk' },
  { nameEn: 'Docile', nameEs: 'Dócil', up: null, down: null },
  { nameEn: 'Relaxed', nameEs: 'Plácida', up: 'def', down: 'spe' },
  { nameEn: 'Impish', nameEs: 'Agitada', up: 'def', down: 'spa' },
  { nameEn: 'Lax', nameEs: 'Floja', up: 'def', down: 'spd' },
  { nameEn: 'Timid', nameEs: 'Miedosa', up: 'spe', down: 'atk' },
  { nameEn: 'Hasty', nameEs: 'Activa', up: 'spe', down: 'def' },
  { nameEn: 'Serious', nameEs: 'Seria', up: null, down: null },
  { nameEn: 'Jolly', nameEs: 'Alegre', up: 'spe', down: 'spa' },
  { nameEn: 'Naive', nameEs: 'Ingenua', up: 'spe', down: 'spd' },
  { nameEn: 'Modest', nameEs: 'Modesta', up: 'spa', down: 'atk' },
  { nameEn: 'Mild', nameEs: 'Afable', up: 'spa', down: 'def' },
  { nameEn: 'Quiet', nameEs: 'Mansa', up: 'spa', down: 'spe' },
  { nameEn: 'Bashful', nameEs: 'Tímida', up: null, down: null },
  { nameEn: 'Rash', nameEs: 'Alocada', up: 'spa', down: 'spd' },
  { nameEn: 'Calm', nameEs: 'Serena', up: 'spd', down: 'atk' },
  { nameEn: 'Gentle', nameEs: 'Amable', up: 'spd', down: 'def' },
  { nameEn: 'Sassy', nameEs: 'Grosera', up: 'spd', down: 'spe' },
  { nameEn: 'Careful', nameEs: 'Cauta', up: 'spd', down: 'spa' },
  { nameEn: 'Quirky', nameEs: 'Rara', up: null, down: null },
];

function norm(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
}

const BY_NAME = new Map<string, NatureInfo>();
for (const n of NATURES) {
  BY_NAME.set(norm(n.nameEn), n);
  BY_NAME.set(norm(n.nameEs), n);
  // Género neutro o variante terminada en -o usada en algunos traductores ("Osado", "Miedoso", etc.)
  if (n.nameEs.endsWith('a')) {
    BY_NAME.set(norm(`${n.nameEs.slice(0, -1)}o`), n);
  }
}

export function natureModifiers(natureName?: string | null): NatureInfo | null {
  if (!natureName) return null;
  return BY_NAME.get(norm(natureName)) ?? null;
}

export function ivJudgeLabel(iv: number): string {
  if (iv >= 31) return 'Inmejorable';
  if (iv === 30) return 'Fantástico';
  if (iv >= 26) return 'Muy bueno';
  if (iv >= 16) return 'Notable';
  if (iv >= 1) return 'Decente';
  return 'No está mal';
}

export function overallJudgeVerdict(ivs: StatBlock): string {
  const total = ivs.hp + ivs.atk + ivs.def + ivs.spa + ivs.spd + ivs.spe;
  if (total >= 151) return '¡Potencial extraordinario!';
  if (total >= 121) return 'Potencial excelente';
  if (total >= 91) return 'Potencial superior a la media';
  return 'Potencial decente';
}
