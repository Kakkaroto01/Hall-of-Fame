import megaFormsRaw from './data/megaForms.json';
import { natureModifiers } from '../domain/natures';
import type { StatBlock } from '../import/types';

export interface MegaFormInfo {
  id: string;
  baseId: number;
  pokeapiId: number;
  label: string;
  name: string;
  types: string[];
  abilityEn: string;
  abilityEs: string;
  itemEn: string;
  itemEs: string;
  requiredMoveEn: string;
  requiredMoveEs: string;
  weightKg: number;
  baseStats: StatBlock;
}

const MEGA_FORMS = megaFormsRaw as MegaFormInfo[];
const BY_ID = new Map<string, MegaFormInfo>();
const BY_BASE_ID = new Map<number, MegaFormInfo[]>();

for (const m of MEGA_FORMS) {
  BY_ID.set(m.id, m);
  const list = BY_BASE_ID.get(m.baseId) ?? [];
  list.push(m);
  BY_BASE_ID.set(m.baseId, list);
}

function norm(s: string | null | undefined): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function getMegasForSpecies(speciesId: number): MegaFormInfo[] {
  return BY_BASE_ID.get(speciesId) ?? [];
}

export function findMegaById(id: string | null | undefined): MegaFormInfo | null {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

export function detectMegaForEntry(
  speciesId: number,
  heldItem?: string | null,
  moves?: string[] | null,
): MegaFormInfo | null {
  const megas = getMegasForSpecies(speciesId);
  if (megas.length === 0) return null;

  const itemNorm = norm(heldItem);
  if (itemNorm) {
    const byItem = megas.find(
      (m) => (m.itemEs && norm(m.itemEs) === itemNorm) || (m.itemEn && norm(m.itemEn) === itemNorm),
    );
    if (byItem) return byItem;
  }

  if (Array.isArray(moves) && moves.length > 0) {
    const moveNorms = new Set(moves.map(norm).filter(Boolean));
    const byMove = megas.find(
      (m) =>
        (m.requiredMoveEs && moveNorms.has(norm(m.requiredMoveEs))) ||
        (m.requiredMoveEn && moveNorms.has(norm(m.requiredMoveEn))),
    );
    if (byMove) return byMove;
  }

  return null;
}

/**
 * Recalcula las estadísticas reales de la forma Mega según nivel, IVs, EVs y naturaleza.
 * Conserva el PS actual si está disponible (la Megaevolución nunca cambia los PS).
 */
export function recalculateMegaStats(opts: {
  level?: number | null;
  nature?: string | null;
  ivs?: StatBlock | null;
  evs?: StatBlock | null;
  megaBaseStats: StatBlock;
  baseStatsActual?: StatBlock | null;
}): StatBlock {
  const lvl = typeof opts.level === 'number' && opts.level >= 1 && opts.level <= 100 ? opts.level : 50;
  const ivs = opts.ivs ?? { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
  const evs = opts.evs ?? { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  const nat = natureModifiers(opts.nature);

  const calcStat = (key: Exclude<keyof StatBlock, 'hp'>): number => {
    const base = opts.megaBaseStats[key];
    const iv = ivs[key] ?? 31;
    const ev = evs[key] ?? 0;
    const inner = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lvl) / 100) + 5;
    const mult = nat?.up === key ? 110 : nat?.down === key ? 90 : 100;
    return Math.floor((inner * mult) / 100);
  };

  const hpBase = opts.megaBaseStats.hp;
  const hpIv = ivs.hp ?? 31;
  const hpEv = evs.hp ?? 0;
  const calcHp = Math.floor(((2 * hpBase + hpIv + Math.floor(hpEv / 4)) * lvl) / 100) + lvl + 10;

  return {
    hp: opts.baseStatsActual?.hp ?? calcHp,
    atk: calcStat('atk'),
    def: calcStat('def'),
    spa: calcStat('spa'),
    spd: calcStat('spd'),
    spe: calcStat('spe'),
  };
}
