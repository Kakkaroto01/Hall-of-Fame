import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, softDelete, type LocalRow } from '../db/local';
import { useCatalogMaps } from '../domain/useCatalogMaps';
import { buildEditionCarouselItems } from '../catalog/officialGames';
import { GameCarousel, type CarouselGame } from '../ui/GameCarousel';
import { EmptyState } from '../ui/EmptyState';
import { LockeCard } from '../ui/LockeCard';
import { PlusIcon, SwordsIcon, TrashIcon } from '../ui/Icons';

type FilterTab = 'all' | 'in_progress' | 'finished' | 'trash';

export function Lockes() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const { games, versions, groupsById, resolveLockeGame, resolveForm, speciesNameOf } = useCatalogMaps();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedGameFilter = searchParams.get('game') ?? '';
  const [onlyPlayedGames, setOnlyPlayedGames] = useState(false);
  const [tab, setTab] = useState<FilterTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [allLockes, allEntries] = await Promise.all([
      db.locke.filter((l) => !me || l.owner_id === me || !l.owner_id).toArray(),
      db.pokemon_entry.filter((e) => !e.deleted_at).toArray(),
    ]);
    return { lockes: allLockes, entries: allEntries };
  }, [me]);

  const allLockes = data?.lockes ?? [];
  const live = useMemo(() => allLockes.filter((l) => !l.deleted_at), [allLockes]);
  const trashed = useMemo(() => allLockes.filter((l) => Boolean(l.deleted_at)), [allLockes]);

  const entriesByLocke = useMemo(() => {
    const map = new Map<string, LocalRow[]>();
    for (const e of data?.entries ?? []) {
      const lid = String(e.locke_id ?? '');
      const list = map.get(lid) ?? [];
      list.push(e);
      map.set(lid, list);
    }
    return map;
  }, [data?.entries]);

  const speciesInfoOf = (entry: LocalRow) => {
    const form = resolveForm(entry.form_id as string | undefined, entry);
    return { pokeapiId: form?.pokeapi_id ?? 0, label: speciesNameOf(form) };
  };

  const rawCarousel = useMemo(
    () => buildEditionCarouselItems(games, versions, groupsById),
    [games, versions, groupsById],
  );

  const countsByFilterId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of live) {
      const gm = resolveLockeGame(l);
      if (gm.versionId) counts.set(gm.versionId, (counts.get(gm.versionId) ?? 0) + 1);
      if (gm.gameId && gm.gameId !== gm.versionId) {
        counts.set(gm.gameId, (counts.get(gm.gameId) ?? 0) + 1);
      }
    }
    return counts;
  }, [live, resolveLockeGame]);

  const carouselGames = useMemo<CarouselGame[]>(() => {
    const enriched: CarouselGame[] = rawCarousel.map((item) => ({
      ...item,
      lockeCount: countsByFilterId.get(item.id) ?? 0,
    }));

    const knownKeys = new Set<string>();
    for (const item of enriched) {
      knownKeys.add(item.id);
      if (item.gameId) knownKeys.add(item.gameId);
      if (item.versionId) knownKeys.add(item.versionId);
    }

    for (const l of live) {
      const gm = resolveLockeGame(l);
      if (gm.gameId && !knownKeys.has(gm.gameId) && gm.gameName) {
        knownKeys.add(gm.gameId);
        enriched.push({
          id: gm.gameId,
          gameId: gm.gameId,
          name: gm.gameName,
          kind: 'hackrom',
          groupName: 'Hackroms y fangames',
          accent: gm.accent,
          coverUrl: gm.coverUrl,
          consoleLabel: gm.consoleLabel ?? 'Hackrom / Fangame',
          generation: gm.generation,
          gradient: [gm.accent, '#0f172a'],
          mascotIds: [25],
          lockeCount: countsByFilterId.get(gm.gameId) ?? 0,
          versions: gm.versionLabel ? [gm.versionLabel] : [],
        });
      }
    }

    if (onlyPlayedGames) {
      const played = enriched.filter((g) => (g.lockeCount ?? 0) > 0);
      if (played.length > 0) return played;
    }
    return enriched;
  }, [rawCarousel, countsByFilterId, live, resolveLockeGame, onlyPlayedGames]);

  const activeGameFilterObj = useMemo(
    () =>
      carouselGames.find((g) => g.id === selectedGameFilter || g.gameId === selectedGameFilter) ??
      null,
    [carouselGames, selectedGameFilter],
  );

  const visible = useMemo(
    () =>
      live
        .filter((l) => {
          if (selectedGameFilter) {
            const gm = resolveLockeGame(l);
            const isVersionItem = Boolean(activeGameFilterObj?.versionId);
            const matches = isVersionItem
              ? gm.versionId === selectedGameFilter || (!gm.versionId && gm.gameId === activeGameFilterObj?.gameId)
              : gm.gameId === selectedGameFilter || gm.versionId === selectedGameFilter;
            if (!matches) return false;
          }
          if (tab === 'in_progress') return l.status === 'in_progress';
          if (tab === 'finished') return l.status !== 'in_progress';
          return true;
        })
        .sort((a, b) =>
          String(b.started_on ?? b.updated_at ?? '').localeCompare(String(a.started_on ?? a.updated_at ?? '')),
        ),
    [live, selectedGameFilter, activeGameFilterObj, tab, resolveLockeGame],
  );

  const shown = tab === 'trash' ? trashed : visible;

  const selectGameFilter = (gameId: string) => {
    if (!gameId) setSearchParams({});
    else setSearchParams({ game: gameId });
  };

  const moveToTrash = async (id: string) => {
    if (!confirm('¿Mover este locke a la papelera? Podrás restaurarlo más tarde.')) return;
    setBusyId(id);
    try {
      await softDelete('locke', id);
    } finally {
      setBusyId(null);
    }
  };

  const restore = async (id: string) => {
    setBusyId(id);
    try {
      await saveRow('locke', id, { deleted_at: null });
    } finally {
      setBusyId(null);
    }
  };

  const playedGamesCount = rawCarousel.filter((g) => (countsByFilterId.get(g.id) ?? 0) > 0).length;
  const newLockeHref =
    activeGameFilterObj && !(activeGameFilterObj.gameId ?? activeGameFilterObj.id).startsWith('custom:')
      ? `/lockes/nuevo?game=${encodeURIComponent(activeGameFilterObj.id)}`
      : '/lockes/nuevo';

  return (
    <section className="page page--wide">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Mis lockes</h1>
          <p className="page__lead">
            Explora tus aventuras por juego, filtra desde el carrusel de portadas y consulta el archivo completo de cada entrega.
          </p>
        </div>
        <div className="page__actions">
          <Link to={newLockeHref} className="btn btn--primary">
            <PlusIcon size={16} />
            <span>{activeGameFilterObj ? `Nuevo locke en ${activeGameFilterObj.name.replace(/^Pokémon /, '')}` : 'Nuevo locke'}</span>
          </Link>
        </div>
      </div>

      {carouselGames.length > 0 && (
        <div className="panel">
          <div className="section-head">
            <div>
              <h2>Portadas y ediciones</h2>
              <p className="muted small">
                Desliza por las portadas y pulsa sobre la portada centrada para filtrar solo los lockes jugados en esa edición.
              </p>
            </div>
            <div className="actions">
              {playedGamesCount > 0 && (
                <button
                  type="button"
                  className={onlyPlayedGames ? 'btn btn--gold btn--sm' : 'btn btn--secondary btn--sm'}
                  onClick={() => setOnlyPlayedGames((v) => !v)}
                >
                  {onlyPlayedGames ? 'Mostrando mis juegos' : `Solo mis juegos (${playedGamesCount})`}
                </button>
              )}
              {selectedGameFilter && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => selectGameFilter('')}>
                  Ver todos los juegos
                </button>
              )}
            </div>
          </div>

          <GameCarousel
            games={carouselGames}
            selectedId={selectedGameFilter || undefined}
            onOpen={(g) => selectGameFilter(g.id === selectedGameFilter ? '' : g.id)}
            openLabel={(shortName, g) =>
              g.id === selectedGameFilter
                ? `Mostrando ${shortName} · Pulsa para ver todos`
                : `Filtrar lockes de ${shortName}`
            }
          />
        </div>
      )}

      <div className="section-head">
        <div className="seg" role="tablist" aria-label="Filtrar lockes">
          <button type="button" role="tab" aria-selected={tab === 'all'} onClick={() => setTab('all')}>
            Todos ({live.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'in_progress'}
            onClick={() => setTab('in_progress')}
          >
            En curso ({live.filter((l) => l.status === 'in_progress').length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'finished'}
            onClick={() => setTab('finished')}
          >
            Finalizados ({live.filter((l) => l.status !== 'in_progress').length})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'trash'} onClick={() => setTab('trash')}>
            Papelera ({trashed.length})
          </button>
        </div>

        {activeGameFilterObj && (
          <div className="actions">
            <span className="game-pill" style={{ ['--game-accent' as string]: activeGameFilterObj.accent }}>
              <span className="game-pill__dot" />
              <span>Juego: {activeGameFilterObj.name}</span>
            </span>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => selectGameFilter('')}>
              Quitar filtro
            </button>
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={tab === 'trash' ? <TrashIcon size={24} /> : <SwordsIcon size={24} />}
          title={
            tab === 'trash'
              ? 'La papelera está vacía'
              : activeGameFilterObj
                ? `Sin lockes en ${activeGameFilterObj.name}`
                : 'No hay lockes en esta vista'
          }
          description={
            tab === 'trash'
              ? 'Los lockes que envíes a la papelera aparecerán aquí para poder recuperarlos.'
              : activeGameFilterObj
                ? 'Puedes empezar uno nuevo en este juego o limpiar el filtro para ver tus demás aventuras.'
                : 'Empieza una nueva aventura para registrar tus capturas, caídos y campeones.'
          }
          action={
            tab !== 'trash' ? (
              <div className="actions">
                {activeGameFilterObj && (
                  <button type="button" className="btn btn--secondary" onClick={() => selectGameFilter('')}>
                    Ver todos los juegos
                  </button>
                )}
                <Link to={newLockeHref} className="btn btn--primary">
                  <PlusIcon size={16} />
                  <span>Nuevo locke</span>
                </Link>
              </div>
            ) : undefined
          }
        />
      ) : (
        <ul className="list">
          {shown.map((l) => (
            <LockeCard
              key={l.id}
              locke={l}
              meta={resolveLockeGame(l)}
              entries={entriesByLocke.get(l.id) ?? []}
              speciesNameFor={speciesInfoOf}
              primaryHref={`/lockes/${l.id}`}
              hallHref={`/hall/${l.id}`}
              showVisibility
              isTrash={tab === 'trash'}
              busy={busyId === l.id}
              onRestore={() => void restore(l.id)}
              onTrash={() => void moveToTrash(l.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
