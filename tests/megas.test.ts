import { describe, it, expect } from 'vitest';
import {
  detectMegaForEntry,
  findMegaById,
  getMegasForSpecies,
  recalculateMegaStats,
} from '../src/catalog/megas';

describe('Mega Evolutions catalog & stats', () => {
  it('devuelve las megaevoluciones de Charizard y Rayquaza', () => {
    const charizardMegas = getMegasForSpecies(6);
    expect(charizardMegas.length).toBe(2);
    const megaX = findMegaById('charizardmegax');
    expect(megaX?.pokeapiId).toBe(10034);
    expect(megaX?.types).toEqual(['fire', 'dragon']);
    expect(megaX?.abilityEs).toBe('Garra Dura');

    const rayMegas = getMegasForSpecies(384);
    expect(rayMegas[0]?.abilityEs).toBe('Ráfaga Delta');
  });

  it('detecta automáticamente la Mega por piedra equipada en ES/EN o movimiento Ascenso Draco', () => {
    expect(detectMegaForEntry(6, 'Charizardita X', null)?.id).toBe('charizardmegax');
    expect(detectMegaForEntry(6, 'Charizardite Y', null)?.id).toBe('charizardmegay');
    expect(detectMegaForEntry(383, 'Prisma Rojo', null)?.id).toBe('groudonprimal');
    expect(detectMegaForEntry(384, null, ['Ascenso Draco', 'Terremoto'])?.id).toBe('rayquazamega');
    expect(detectMegaForEntry(6, 'Restos', null)).toBeNull();
  });

  it('recalcula las estadísticas de la Mega con nivel, IVs, EVs y naturaleza preservando PS', () => {
    const megaX = findMegaById('charizardmegax')!;
    const stats = recalculateMegaStats({
      level: 50,
      nature: 'Firme',
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      evs: { hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 },
      megaBaseStats: megaX.baseStats,
      baseStatsActual: { hp: 153, atk: 149, def: 98, spa: 116, spd: 106, spe: 152 },
    });

    expect(stats.hp).toBe(153);
    // Lv 50 252+ Atk (Base 130): ((260+31+63)*50/100 + 5) * 1.1 = 200
    expect(stats.atk).toBe(200);
    // Lv 50 252 Spe (Base 100): (100 + 15 + 31 + 5) = 152
    expect(stats.spe).toBe(152);
  });
});
