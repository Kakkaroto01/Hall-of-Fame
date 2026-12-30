import { describe, it, expect } from 'vitest';
import esNames from '../src/catalog/data/names.es.json';
import enNames from '../src/catalog/data/names.en.json';
import type { NameTables } from '../src/catalog/names';
import { resolveMoveInfo } from '../src/catalog/moves';
import { inferGameFromText } from '../src/catalog/officialGames';
import { hallAnimatedCandidates } from '../src/catalog/sprites';
import { natureModifiers } from '../src/domain/natures';
import { entryToShowdownPokepaste } from '../src/domain/pokepaste';

const ES = esNames as NameTables;
const EN = enNames as NameTables;

describe('officialGames & inferGameFromText', () => {
  it('detecta USUM Expanded como Gen 7 con portada local', () => {
    const res = inferGameFromText('USUM Expanded');
    expect(res).not.toBeNull();
    expect(res?.generation).toBe(7);
    expect(res?.spriteSet).toBe('home');
    expect(res?.gameName).toBe('USUM Expanded');
    expect(res?.coverUrl).toBe('/covers/usum-expanded.png');
  });

  it('detecta "X" exacto como Pokémon X (Gen 6 oficial, no hackrom)', () => {
    const res = inferGameFromText('X');
    expect(res).not.toBeNull();
    expect(res?.gameName).toBe('Pokémon X / Y');
    expect(res?.versionLabel).toBe('X');
    expect(res?.generation).toBe(6);
    expect(res?.coverUrl).toBe('/covers/x.png');
  });

  it('detecta Blanco 2 / Black 2 como Gen 5 (DS)', () => {
    const res = inferGameFromText('Pokémon Blanco 2');
    expect(res).not.toBeNull();
    expect(res?.generation).toBe(5);
    expect(res?.spriteSet).toBe('black-white');
    expect(res?.coverUrl).toBe('/covers/blanco-2.png');
  });

  it('detecta Esmeralda como Gen 3 (GBA)', () => {
    const res = inferGameFromText('Esmeralda Randomlocke');
    expect(res).not.toBeNull();
    expect(res?.generation).toBe(3);
    expect(res?.spriteSet).toBe('emerald');
  });
});

describe('hallAnimatedCandidates', () => {
  it('usa sprites animados pixel art Gen V para juegos de 5ª gen', () => {
    const r = hallAnimatedCandidates({
      pokeapiId: 598,
      set: 'black-white',
      generation: 5,
      shiny: false,
    });
    expect(r.pixelated).toBe(true);
    expect(r.urls[0]).toContain('/versions/generation-v/black-white/animated/598.gif');
    expect(r.styleLabel).toContain('Gen 5');
  });

  it('usa modelos 3D animados (Showdown) para juegos de 7ª gen y soporta shiny', () => {
    const r = hallAnimatedCandidates({
      pokeapiId: 78,
      set: 'home',
      generation: 7,
      shiny: true,
    });
    expect(r.pixelated).toBe(false);
    expect(r.urls[0]).toContain('/other/showdown/shiny/78.gif');
    expect(r.styleLabel).toContain('Modelo 3D animado');
  });
});

describe('moves, natures & Pokepaste Showdown', () => {
  it('resuelve tipo y categoría de ataques tanto en español como en inglés', () => {
    const giro = resolveMoveInfo('Giro Fuego', ES, EN);
    expect(giro.type).toBe('fire');
    expect(giro.category).toBe('special');
    expect(giro.nameEn).toBe('Fire Spin');

    const sd = resolveMoveInfo('Swords Dance', ES, EN);
    expect(sd.type).toBe('normal');
    expect(sd.category).toBe('status');
    expect(sd.nameEn).toBe('Swords Dance');
  });

  it('resuelve modificadores de naturaleza en español e inglés', () => {
    expect(natureModifiers('Alegre')).toMatchObject({ nameEn: 'Jolly', up: 'spe', down: 'spa' });
    expect(natureModifiers('Firme')).toMatchObject({ nameEn: 'Adamant', up: 'atk', down: 'spa' });
  });

  it('genera un Pokepaste estándar en inglés para Pokémon Showdown', () => {
    const paste = entryToShowdownPokepaste({
      entry: {
        id: 'e1',
        version: 1,
        nickname: 'Perdigon',
        level: 21,
        gender: 'M',
        nature: 'Alegre',
        ability: 'Absorbe Fuego',
        held_item: 'Carbón',
        is_shiny: true,
        moves: ['Giro Fuego', 'Ataque Rápido'],
        evs: { hp: 0, atk: 252, def: 0, spa: 0, spd: 4, spe: 252 },
        ivs: { hp: 31, atk: 31, def: 31, spa: 12, spd: 31, spe: 31 },
      },
      speciesId: 78,
      esNames: ES,
      enNames: EN,
    });

    expect(paste).toContain('Perdigon (Rapidash) (M) @ Charcoal');
    expect(paste).toContain('Ability: Flash Fire');
    expect(paste).toContain('Level: 21');
    expect(paste).toContain('Shiny: Yes');
    expect(paste).toContain('EVs: 252 Atk / 4 SpD / 252 Spe');
    expect(paste).toContain('Jolly Nature');
    expect(paste).toContain('IVs: 12 SpA');
    expect(paste).toContain('- Fire Spin');
    expect(paste).toContain('- Quick Attack');
  });
});
