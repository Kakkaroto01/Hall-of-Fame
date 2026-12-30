import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, type GameVersionRow } from '../db/local';
import { loadCarouselGames } from '../catalog/remote';
import { GameCarousel, type CarouselGame } from '../ui/GameCarousel';
import { Breadcrumbs } from '../ui/Breadcrumbs';

export function NewLocke() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedGameId = searchParams.get('game');

  const [games, setGames] = useState<CarouselGame[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(preselectedGameId);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [versions, setVersions] = useState<GameVersionRow[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [startedOn, setStartedOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [visibility, setVisibility] = useState<'private' | 'friends' | 'community'>('private');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCarouselGames().then((loaded) => {
      setGames(loaded);
      if (loaded.length > 0) {
        const picked =
          loaded.find((g) => g.id === preselectedGameId || g.gameId === preselectedGameId) ?? loaded[0];
        setSelectedItemId(picked.id);
        setSelectedGameId(picked.gameId ?? picked.id);
        if (picked.versionId) setSelectedVersionId(picked.versionId);
      }
    });
  }, [preselectedGameId]);

  const currentGame = games.find((g) => g.id === selectedItemId);

  const selectCarouselItem = (g: CarouselGame) => {
    setSelectedItemId(g.id);
    setSelectedGameId(g.gameId ?? g.id);
    if (g.versionId) setSelectedVersionId(g.versionId);
  };

  useEffect(() => {
    let alive = true;
    if (!selectedGameId) {
      setVersions([]);
      setSelectedVersionId(null);
      return;
    }
    db.game_version
      .where('game_id')
      .equals(selectedGameId)
      .toArray()
      .then((list) => {
        if (!alive) return;
        const sorted = [...list].sort((a, b) => a.sort_order - b.sort_order);
        setVersions(sorted);
        setSelectedVersionId((cur) =>
          cur && sorted.some((v) => v.id === cur) ? cur : sorted[0]?.id ?? null,
        );
      });
    return () => {
      alive = false;
    };
  }, [selectedGameId]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Ponle un título a la aventura.');
      return;
    }
    if (!selectedVersionId) {
      setError('Elige una versión de juego.');
      return;
    }
    setSaving(true);
    try {
      const id = crypto.randomUUID();
      const now = new Date().toISOString().slice(0, 10);
      await saveRow('locke', id, {
        owner_id: me,
        title: title.trim(),
        game_version_id: selectedVersionId,
        started_on: startedOn || now,
        status: 'in_progress',
        result: null,
        rules: {},
        difficulty: null,
        rival_user_id: null,
        rival_locke_id: null,
        description: null,
        visibility,
        version: 1,
      });
      navigate(`/lockes/${id}`);
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="page">
      <Breadcrumbs items={[{ label: 'Mis lockes', to: '/lockes' }, { label: 'Nuevo locke' }]} />
      <div className="page__head">
        <div className="page__title-group">
          <h1>Nuevo locke</h1>
          <p className="page__lead">Elige el juego de tu aventura y configura cómo quieres compartirla.</p>
        </div>
        <Link to="/lockes" className="btn btn--ghost">Cancelar</Link>
      </div>

      <form onSubmit={create} className="stack" style={{ maxWidth: 760 }}>
        <div className="panel">
          <h2>1. Elige el juego</h2>
          <GameCarousel
            games={games}
            selectedId={selectedItemId ?? undefined}
            onSelect={selectCarouselItem}
            onOpen={selectCarouselItem}
            openLabel={(name) => `Seleccionar ${name}`}
          />
        </div>

        <div className="panel">
          <h2>2. Detalles de la aventura</h2>
          <label>
            Título de la aventura
            <input
              required
              placeholder="Ej. Esmeralda Randomlocke con amigos"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="form-grid">
            {currentGame && versions.length > 0 && (
              <label>
                Edición / versión
                <select
                  required
                  value={selectedVersionId ?? ''}
                  onChange={(e) => setSelectedVersionId(e.target.value || null)}
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>{v.label}</option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Fecha de inicio
              <input
                type="date"
                required
                value={startedOn}
                onChange={(e) => setStartedOn(e.target.value)}
              />
            </label>
            <label>
              Quién puede verlo
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as 'private' | 'friends' | 'community')}>
                <option value="private">Privado (solo tú)</option>
                <option value="friends">Amigos</option>
                <option value="community">Comunidad (rankings)</option>
              </select>
            </label>
          </div>

          {!currentGame && games.length > 0 && (
            <p className="muted small">Selecciona un juego en el carrusel superior.</p>
          )}
          {currentGame && versions.length === 0 && (
            <p className="muted small">Este juego aún no tiene versiones cargadas en el catálogo local.</p>
          )}
          {error && <p role="alert" className="msg msg--error">{error}</p>}

          <div className="actions">
            <button className="btn btn--primary" type="submit" disabled={saving || !selectedVersionId}>
              {saving ? 'Creando…' : 'Crear locke'}
            </button>
            <Link to="/lockes" className="btn btn--ghost">Cancelar</Link>
          </div>
        </div>
      </form>
    </section>
  );
}
