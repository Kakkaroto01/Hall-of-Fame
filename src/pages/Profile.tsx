import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { getFirebaseRtdb, rtdbRef, rtdbUpdate } from '../lib/firebase';
import { ThemeToggle } from '../ui/useTheme';
import { AlertIcon, DownloadIcon } from '../ui/Icons';

export function Profile() {
  const { session, profile, refreshProfile } = useAuth();
  const me = session?.uid ?? null;
  const [name, setName] = useState(profile?.display_name ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const openConflicts = useLiveQuery(() => db.conflicts.where('status').equals('open').count(), [], 0);
  const seededRef = useRef(false);

  useEffect(() => {
    if (!seededRef.current && profile?.display_name) {
      seededRef.current = true;
      setName(profile.display_name);
    }
  }, [profile?.display_name]);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !name.trim()) return;
    setSaving(true);
    setSavedMsg(false);
    try {
      await db.profile_cache.put({
        id: me,
        username: profile?.username ?? '',
        display_name: name.trim(),
        avatar_url: profile?.avatar_url ?? null,
      });
      await rtdbUpdate(rtdbRef(getFirebaseRtdb(), `users/${me}`), {
        display_name: name.trim(),
        updated_at: new Date().toISOString(),
      }).catch(() => undefined);
      await refreshProfile();
      setSavedMsg(true);
    } finally {
      setSaving(false);
    }
  };

  const fullTag = profile?.discriminator
    ? `${profile.username}#${profile.discriminator}`
    : profile?.username ?? '—';

  return (
    <section className="page page--narrow">
      <div className="page__head">
        <div className="page__title-group">
          <h1>Perfil y ajustes</h1>
          <p className="page__lead">Tu cuenta de PokeLocke sincronizada, apariencia y copias de seguridad.</p>
        </div>
      </div>

      <div className="panel">
        <div className="actions">
          <span className="avatar" style={{ width: 48, height: 48, fontSize: '1rem' }} aria-hidden="true">
            {(profile?.display_name ?? 'HOF').slice(0, 2).toUpperCase()}
          </span>
          <div>
            <h2>{profile?.display_name ?? 'Entrenador'}</h2>
            <p className="muted small">@{fullTag}</p>
          </div>
        </div>
        <dl className="facts">
          <dt>Cuenta vinculada</dt>
          <dd>PokeLocke (sincronización en la nube)</dd>
          <dt>Rol</dt>
          <dd>{profile?.role === 'admin' ? 'Administrador' : 'Entrenador'}</dd>
        </dl>
      </div>

      <div className="panel">
        <h2>Apariencia</h2>
        <p className="muted small">Elige entre modo claro, oscuro o seguir la configuración de tu dispositivo.</p>
        <ThemeToggle />
      </div>

      <form onSubmit={saveName} className="panel">
        <h2>Nombre para mostrar</h2>
        <label>
          Nombre visible
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {savedMsg && <p className="msg msg--ok" role="status">Nombre actualizado correctamente.</p>}
        <div>
          <button className="btn btn--primary" type="submit" disabled={saving || !name.trim()}>
            {saving ? 'Guardando…' : 'Guardar nombre'}
          </button>
        </div>
      </form>

      <div className="panel">
        <h2>Datos y sincronización</h2>
        <div className="actions">
          <Link to="/exportar" className="btn btn--secondary">
            <DownloadIcon size={15} />
            <span>Exportar respaldo JSON</span>
          </Link>
          <Link to="/conflictos" className={openConflicts > 0 ? 'btn btn--danger' : 'btn btn--ghost'}>
            <AlertIcon size={15} />
            <span>Conflictos ({openConflicts})</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
