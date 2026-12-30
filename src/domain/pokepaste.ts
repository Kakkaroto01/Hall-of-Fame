import type { NameTables } from '../catalog/names';
import { resolveMoveInfo } from '../catalog/moves';
import type { LocalRow } from '../db/local';
import type { StatBlock } from '../import/types';
import { natureModifiers } from './natures';

const SD_STATS: { key: keyof StatBlock; label: string }[] = [
  { key: 'hp', label: 'HP' },
  { key: 'atk', label: 'Atk' },
  { key: 'def', label: 'Def' },
  { key: 'spa', label: 'SpA' },
  { key: 'spd', label: 'SpD' },
  { key: 'spe', label: 'Spe' },
];

function norm(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function translateFromTable(
  value: string,
  picker: (t: NameTables) => string[],
  esNames?: NameTables | null,
  enNames?: NameTables | null,
): string {
  const k = norm(value);
  if (!k) return value;
  if (esNames && enNames) {
    const esList = picker(esNames);
    const enList = picker(enNames);
    const idxEs = esList.findIndex((x, i) => i > 0 && x && norm(x) === k);
    if (idxEs > 0 && enList[idxEs]) return enList[idxEs]!;
    const idxEn = enList.findIndex((x, i) => i > 0 && x && norm(x) === k);
    if (idxEn > 0 && enList[idxEn]) return enList[idxEn]!;
  }
  return value;
}

const TERA_ES_TO_EN: Record<string, string> = {
  acero: 'Steel', agua: 'Water', bicho: 'Bug', dragon: 'Dragon', electrico: 'Electric',
  fantasma: 'Ghost', fuego: 'Fire', hada: 'Fairy', hielo: 'Ice', lucha: 'Fighting',
  normal: 'Normal', planta: 'Grass', psiquico: 'Psychic', roca: 'Rock', siniestro: 'Dark',
  tierra: 'Ground', veneno: 'Poison', volador: 'Flying', astral: 'Stellar',
};

/**
 * Convierte una ficha Pokémon del Hall of Fame al formato estándar
 * Pokémon Showdown / Pokepaste (en inglés para compatibilidad total).
 */
export function entryToShowdownPokepaste({
  entry,
  speciesId,
  formName,
  esNames,
  enNames,
}: {
  entry: LocalRow;
  speciesId?: number | null;
  formName?: string | null;
  esNames?: NameTables | null;
  enNames?: NameTables | null;
}): string {
  const speciesEn =
    (speciesId && enNames?.species[speciesId]) ||
    formName ||
    (speciesId && esNames?.species[speciesId]) ||
    'Pokemon';

  const nickname = typeof entry.nickname === 'string' && entry.nickname.trim() ? entry.nickname.trim() : null;
  const gender = entry.gender === 'M' || entry.gender === 'F' ? ` (${entry.gender})` : '';
  const rawItem = typeof entry.held_item === 'string' && entry.held_item.trim() ? entry.held_item.trim() : null;
  const itemEn = rawItem ? translateFromTable(rawItem, (t) => t.items, esNames, enNames) : null;

  const headName = nickname && norm(nickname) !== norm(speciesEn)
    ? `${nickname} (${speciesEn})`
    : speciesEn;
  const line1 = `${headName}${gender}${itemEn ? ` @ ${itemEn}` : ''}`;

  const lines: string[] = [line1];

  const rawAbility = typeof entry.ability === 'string' && entry.ability.trim() ? entry.ability.trim() : null;
  if (rawAbility) {
    lines.push(`Ability: ${translateFromTable(rawAbility, (t) => t.abilities, esNames, enNames)}`);
  }

  if (typeof entry.level === 'number' && entry.level > 0) {
    lines.push(`Level: ${entry.level}`);
  }

  if (entry.is_shiny) {
    lines.push('Shiny: Yes');
  }

  if (typeof entry.tera_type === 'string' && entry.tera_type.trim()) {
    const tNorm = norm(entry.tera_type);
    const teraEn = TERA_ES_TO_EN[tNorm] ?? entry.tera_type.trim();
    lines.push(`Tera Type: ${teraEn}`);
  }

  const evs = (entry.evs as StatBlock | null) ?? null;
  if (evs) {
    const parts = SD_STATS.filter((s) => (Number(evs[s.key]) || 0) > 0).map(
      (s) => `${Number(evs[s.key])} ${s.label}`,
    );
    if (parts.length > 0) {
      lines.push(`EVs: ${parts.join(' / ')}`);
    }
  }

  const rawNature = typeof entry.nature === 'string' && entry.nature.trim() ? entry.nature.trim() : null;
  if (rawNature) {
    const mod = natureModifiers(rawNature);
    const natureEn =
      mod?.nameEn ?? translateFromTable(rawNature, (t) => t.natures, esNames, enNames);
    lines.push(`${natureEn} Nature`);
  }

  const ivs = (entry.ivs as StatBlock | null) ?? null;
  if (ivs) {
    const parts = SD_STATS.filter((s) => Number(ivs[s.key]) !== 31).map(
      (s) => `${Number(ivs[s.key])} ${s.label}`,
    );
    if (parts.length > 0) {
      lines.push(`IVs: ${parts.join(' / ')}`);
    }
  }

  const moves = Array.isArray(entry.moves) ? (entry.moves as string[]).filter(Boolean) : [];
  for (const mv of moves.slice(0, 4)) {
    const info = resolveMoveInfo(mv, esNames, enNames);
    lines.push(`- ${info.nameEn}`);
  }

  return lines.join('\n');
}
