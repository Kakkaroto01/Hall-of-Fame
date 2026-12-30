import moveMetaRaw from './data/moveMeta.json';
import type { NameTables } from './names';

export type MoveCategory = 'physical' | 'special' | 'status';

export interface MoveInfo {
  id: number | null;
  nameEs: string;
  nameEn: string;
  type: string | null;
  category: MoveCategory | null;
}

type RawMetaEntry = [string, 'P' | 'S' | 'T'] | null;
const MOVE_META = moveMetaRaw as RawMetaEntry[];

const CAT_MAP: Record<'P' | 'S' | 'T', MoveCategory> = {
  P: 'physical',
  S: 'special',
  T: 'status',
};

export const MOVE_CATEGORY_LABEL: Record<MoveCategory, string> = {
  physical: 'Físico',
  special: 'Especial',
  status: 'Estado',
};

function normName(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const indexCache = new WeakMap<NameTables, Map<string, number>>();

function indexOfMoves(tables: NameTables | null | undefined): Map<string, number> | null {
  if (!tables) return null;
  let map = indexCache.get(tables);
  if (!map) {
    map = new Map<string, number>();
    tables.moves.forEach((name, id) => {
      if (id > 0 && name) map!.set(normName(name), id);
    });
    indexCache.set(tables, map);
  }
  return map;
}

/**
 * Resuelve el tipo elemental, categoría y nombre EN/ES de un movimiento
 * buscando tanto por el nombre en español (PKHeX) como por su nombre en inglés (Showdown).
 */
export function resolveMoveInfo(
  moveName: string,
  esNames?: NameTables | null,
  enNames?: NameTables | null,
): MoveInfo {
  const key = normName(moveName);
  const id =
    (key ? indexOfMoves(esNames)?.get(key) : undefined) ??
    (key ? indexOfMoves(enNames)?.get(key) : undefined) ??
    null;

  if (id !== null) {
    const raw = MOVE_META[id] ?? null;
    return {
      id,
      nameEs: esNames?.moves[id] || moveName,
      nameEn: enNames?.moves[id] || moveName,
      type: raw?.[0] ?? null,
      category: raw?.[1] ? CAT_MAP[raw[1]] : null,
    };
  }

  return {
    id: null,
    nameEs: moveName,
    nameEn: moveName,
    type: null,
    category: null,
  };
}
