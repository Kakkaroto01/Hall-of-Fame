import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  db,
  type FormRow,
  type GameGroupRow,
  type GameRow,
  type GameVersionRow,
  type LocalRow,
  type SpeciesRow,
} from '../db/local';
import { loadNames, type NameTables } from '../catalog/names';
import { DISPLAY_LANG } from '../config';
import { entryToCard, spriteSetOf } from './card';
import type { CardAward, CardData } from '../ui/PokemonCard';
import {
  consoleLabelForGeneration,
  coverUrlFor,
  ensureOfficialGames,
  gameVisualFor,
  inferGameFromText,
  spriteSetForGeneration,
} from '../catalog/officialGames';
import type { SpriteSet } from '../catalog/sprites';

export interface ResolvedLockeGame {
  gameId: string | null;
  gameName: string | null;
  versionId: string | null;
  versionLabel: string | null;
  groupName: string | null;
  generation: number | null;
  consoleLabel: string | null;
  accent: string;
  coverUrl: string | null;
  spriteSet: SpriteSet;
  features?: Record<string, unknown>;
}

/**
 * Expone mapas reactivos del catálogo local (formas, especies, juegos y nombres traducidos)
 * y helpers para renderizar tarjetas reales sin placeholders.
 */
export function useCatalogMaps() {
  const [names, setNames] = useState<NameTables | null>(null);

  useEffect(() => {
    void ensureOfficialGames();
  }, []);

  useEffect(() => {
    let alive = true;
    loadNames(DISPLAY_LANG).then((t) => {
      if (alive) setNames(t);
    });
    return () => {
      alive = false;
    };
  }, []);

  const raw = useLiveQuery(async () => {
    const [forms, species, games, versions, groups] = await Promise.all([
      db.form.toArray(),
      db.species.toArray(),
      db.game.toArray(),
      db.game_version.toArray(),
      db.game_group.toArray(),
    ]);
    return { forms, species, games, versions, groups };
  }, []);

  const formsById = useMemo(() => new Map<string, FormRow>((raw?.forms ?? []).map((f) => [f.id, f])), [raw?.forms]);
  const speciesById = useMemo(() => new Map<number, SpeciesRow>((raw?.species ?? []).map((s) => [s.id, s])), [raw?.species]);
  const gamesById = useMemo(() => new Map<string, GameRow>((raw?.games ?? []).map((g) => [g.id, g])), [raw?.games]);
  const versionsById = useMemo(() => new Map<string, GameVersionRow>((raw?.versions ?? []).map((v) => [v.id, v])), [raw?.versions]);
  const groupsById = useMemo(() => new Map<string, GameGroupRow>((raw?.groups ?? []).map((g) => [g.id, g])), [raw?.groups]);

  const speciesNameOf = (form?: FormRow, speciesId?: number): string => {
    const sid = form?.species_id ?? speciesId;
    if (sid && names?.species[sid]) return names.species[sid]!;
    if (sid && speciesById.get(sid)?.name) return speciesById.get(sid)!.name;
    if (form?.name) return form.name;
    return 'Pokémon';
  };

  /**
   * Resuelve la forma a partir de `form_id`:
   * 1) busca en `db.form`,
   * 2) si viene con formato `<speciesId>:<formKey>` (p. ej. `"25:base"` o `"26:form-1"` desde LockeLauncher)
   *    deriva el `pokeapi_id`, el nombre de forma y los tipos aunque `db.form` esté vacío.
   */
  const resolveForm = (formId?: string | null, entry?: LocalRow | null): FormRow | undefined => {
    if (formId) {
      const exact = formsById.get(formId);
      if (exact) return exact;
      const [rawSid, rawKey] = formId.split(':');
      const sid = Number(rawSid);
      if (Number.isInteger(sid) && sid > 0) {
        const speciesForms = (raw?.forms ?? []).filter((f) => f.species_id === sid);
        const byKey = speciesForms.find((f) => !rawKey || f.form_key === rawKey);
        if (byKey) return byKey;

        const formIdxMatch = rawKey?.match(/^form-(\d+)$/);
        if (formIdxMatch) {
          const idx = Number(formIdxMatch[1]);
          if (speciesForms[idx]) return speciesForms[idx];
        }

        const entryTypes = Array.isArray(entry?.types) ? (entry.types as (string | null)[]) : null;
        const formName = typeof entry?.form_name === 'string' && entry.form_name ? entry.form_name : speciesNameOf(undefined, sid);
        const explicitPokeApiId = typeof entry?.pokeapi_id === 'number' && entry.pokeapi_id > 0 ? entry.pokeapi_id : sid;
        return {
          id: formId,
          species_id: sid,
          form_key: rawKey || 'base',
          name: formName,
          type1: entryTypes?.[0] ?? 'normal',
          type2: entryTypes?.[1] ?? null,
          pokeapi_id: explicitPokeApiId,
        };
      }
    }
    return undefined;
  };

  const gameLabelOf = (versionId?: string | null) => {
    const version = versionId ? versionsById.get(versionId) : undefined;
    const game = version ? gamesById.get(version.game_id) : undefined;
    const group = game?.group_id ? groupsById.get(game.group_id) : undefined;
    const visual = game ? gameVisualFor(game.id, game.name) : null;
    const generation =
      (typeof version?.features?.generation === 'number' ? (version.features.generation as number) : null) ??
      group?.generation ??
      visual?.generation ??
      null;
    return {
      gameId: game?.id ?? null,
      gameName: game?.name ?? null,
      versionId: version?.id ?? null,
      versionLabel: version?.label ?? null,
      groupName: group?.name ?? null,
      generation,
      consoleLabel: visual?.consoleLabel ?? (generation ? consoleLabelForGeneration(generation) : null),
      accent: group?.theme?.accent ?? visual?.accent ?? '#2563eb',
      coverUrl: coverUrlFor(version?.id ?? null, game?.id ?? null),
      features: version?.features,
      spriteSet: spriteSetOf(version?.features),
    };
  };

  const resolveLockeGame = (locke?: LocalRow | null): ResolvedLockeGame => {
    if (!locke) {
      return {
        gameId: null,
        gameName: null,
        versionId: null,
        versionLabel: null,
        groupName: null,
        generation: null,
        consoleLabel: null,
        accent: '#64748b',
        coverUrl: null,
        spriteSet: 'home',
      };
    }

    const byVersion = gameLabelOf(locke.game_version_id as string | undefined);
    const customGen =
      typeof locke.game_generation === 'number' && locke.game_generation >= 1 && locke.game_generation <= 9
        ? locke.game_generation
        : null;
    const rawPokeGame = typeof locke.pokelocke_game === 'string' && locke.pokelocke_game.trim() ? locke.pokelocke_game.trim() : null;
    const inferred = inferGameFromText(rawPokeGame) ?? inferGameFromText(String(locke.title ?? ''));

    if (byVersion.gameName) {
      const generation = customGen ?? byVersion.generation;
      return {
        ...byVersion,
        generation,
        consoleLabel: generation ? consoleLabelForGeneration(generation) : byVersion.consoleLabel,
        spriteSet: customGen ? spriteSetForGeneration(customGen) : byVersion.spriteSet,
        gameName: rawPokeGame && byVersion.gameId?.startsWith('hr-') ? rawPokeGame : byVersion.gameName,
      };
    }

    if (inferred) {
      const gen = customGen ?? inferred.generation ?? null;
      return {
        gameId: inferred.gameId,
        gameName: inferred.gameId.startsWith('hr-') || inferred.gameId.startsWith('fg-')
          ? (rawPokeGame ?? inferred.gameName)
          : inferred.gameName,
        versionId: inferred.versionId,
        versionLabel: inferred.versionLabel,
        groupName: inferred.gameId.startsWith('hr-') || inferred.gameId.startsWith('fg-')
          ? 'Hackroms y fangames'
          : (gen ? `Generación ${gen}` : 'Juego oficial'),
        generation: gen,
        consoleLabel: gen ? consoleLabelForGeneration(gen) : inferred.consoleLabel,
        accent: inferred.accent,
        coverUrl: inferred.coverUrl,
        spriteSet: gen ? spriteSetForGeneration(gen) : inferred.spriteSet,
      };
    }

    if (rawPokeGame) {
      return {
        gameId: `custom:${rawPokeGame.toLowerCase()}`,
        gameName: rawPokeGame,
        versionId: null,
        versionLabel: null,
        groupName: 'Hackroms y fangames',
        generation: customGen,
        consoleLabel: customGen ? consoleLabelForGeneration(customGen) : 'Hackrom / Fangame',
        accent: '#6366f1',
        coverUrl: null,
        spriteSet: customGen ? spriteSetForGeneration(customGen) : 'home',
      };
    }

    return {
      gameId: null,
      gameName: null,
      versionId: null,
      versionLabel: null,
      groupName: null,
      generation: customGen,
      consoleLabel: customGen ? consoleLabelForGeneration(customGen) : null,
      accent: '#64748b',
      coverUrl: null,
      spriteSet: customGen ? spriteSetForGeneration(customGen) : 'home',
    };
  };

  const cardForEntry = (entry: LocalRow, locke?: LocalRow | null, awards: CardAward[] = []): CardData => {
    const form = resolveForm(entry.form_id as string | undefined, entry);
    const { spriteSet } = resolveLockeGame(locke);
    return entryToCard(entry, form, speciesNameOf(form), spriteSet, awards);
  };

  return {
    ready: raw !== undefined,
    names,
    forms: raw?.forms ?? [],
    species: raw?.species ?? [],
    games: raw?.games ?? [],
    versions: raw?.versions ?? [],
    groups: raw?.groups ?? [],
    formsById,
    speciesById,
    gamesById,
    versionsById,
    groupsById,
    resolveForm,
    speciesNameOf,
    gameLabelOf,
    resolveLockeGame,
    cardForEntry,
  };
}
