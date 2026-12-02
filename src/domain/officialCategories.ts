import { db } from '../db/local';

export const OFFICIAL_CATEGORIES = [
  { id: 'official:league_team', key: 'league_team', name: 'Equipo de la Liga', description: 'Formó parte del equipo titular en la Liga Pokémon.', selection: 'league_team', scores_points: true },
  { id: 'official:league_mvp', key: 'league_mvp', name: 'MVP de la Liga', description: 'El Pokémon más decisivo durante la Liga Pokémon.', selection: 'league_mvp', scores_points: true },
  { id: 'official:game_mvp', key: 'game_mvp', name: 'MVP del juego', description: 'El jugador más valioso de toda la aventura.', selection: 'game_mvp', scores_points: true },
  { id: 'official:locke_god', key: 'locke_god', name: 'Dios del Locke', description: 'Actuación legendaria que definió el Nuzlocke.', selection: 'manual', scores_points: true },
  { id: 'official:historic', key: 'historic', name: 'Pokémon histórico', description: 'Ejemplar inolvidable por su recorrido o hazaña.', selection: 'manual', scores_points: true },
  { id: 'official:battle_mvp', key: 'battle_mvp', name: 'MVP de combate', description: 'Figura clave en un combate PvP.', selection: 'manual', scores_points: true },
  { id: 'official:series_mvp', key: 'series_mvp', name: 'MVP de la serie', description: 'Mejor Pokémon de una serie PvP completa.', selection: 'manual', scores_points: true },
  { id: 'official:dualocke_legend', key: 'dualocke_legend', name: 'Leyenda de Dualocke', description: 'Dupla legendaria en una aventura cooperativa o Dualocke.', selection: 'manual', scores_points: true },
] as const;

let seeded = false;

/** Garantiza que las 8 categorías oficiales existan en IndexedDB sin encolarlas al servidor. */
export async function ensureOfficialCategories(): Promise<void> {
  if (seeded) return;
  const existing = await db.category.where('id').anyOf(OFFICIAL_CATEGORIES.map((c) => c.id)).toArray();
  if (existing.length < OFFICIAL_CATEGORIES.length) {
    const existingIds = new Set(existing.map((c) => c.id));
    const missing = OFFICIAL_CATEGORIES.filter((c) => !existingIds.has(c.id)).map((c) => ({
      ...c,
      kind: 'official',
      owner_id: null,
      visibility: 'community',
      revision: 1,
      version: 1,
    }));
    if (missing.length > 0) await db.category.bulkPut(missing);
  }
  seeded = true;
}
