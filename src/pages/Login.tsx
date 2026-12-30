import { useState } from 'react';
import { authMessage, createUserProfile } from '../auth/AuthProvider';
import {
  createUserWithEmailAndPassword,
  getFirebaseAuth,
  normalizePokeLockeEmail,
  signInWithEmailAndPassword,
} from '../lib/firebase';
import { BrandCrest } from '../ui/Icons';
import { ThemeToggle } from '../ui/useTheme';
import { AmbientMotes } from '../ui/AmbientMotes';

export function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const auth = getFirebaseAuth();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const email = normalizePokeLockeEmail(identifier);
    if (!email) {
      setError('Introduce tu usuario de PokeLocke o correo electrónico.');
      return;
    }
    setSending(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await createUserProfile(cred.user.uid, identifier);
      }
    } catch (err: unknown) {
      setError(authMessage(err as { code?: string; message?: string }) ?? String((err as { message?: string })?.message ?? err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="auth">
      <aside className="auth__visual" aria-hidden="true">
        <AmbientMotes count={6} />
        <div className="auth__visual-brand">
          <span className="brand__badge">
            <BrandCrest size={26} />
          </span>
          <div className="brand__text">
            <span className="brand__name">Hall of Fame</span>
            <span className="brand__sub">Nuzlocke Archive</span>
          </div>
        </div>

        <div className="auth__visual-copy">
          <span className="auth__kicker">Museo Pokémon Personal</span>
          <h2>Cada aventura merece una vitrina inmortal</h2>
          <p>
            Archiva tus equipos de la Liga, evoluciones, estadísticas y caídos honorables.
            Sincronizado directamente con tu cuenta de PokeLocke.
          </p>
          <ul className="auth__visual-pillars">
            <li>Fichas estilo Pokémon HOME</li>
            <li>Ceremonia de Campeones</li>
            <li>Rankings entre amigos</li>
            <li>Offline-first</li>
          </ul>
        </div>
      </aside>

      <div className="auth__panel">
        <div className="auth__card">
          <div className="auth__brand">
            <span className="brand__badge" aria-hidden="true">
              <BrandCrest size={26} />
            </span>
            <div className="brand__text">
              <span className="brand__name">Pokémon Hall of Fame</span>
              <span className="brand__sub">Conectado con PokeLocke</span>
            </div>
          </div>

          <div className="seg" role="tablist" aria-label="Modo de acceso" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => { setMode('login'); setError(null); }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => { setMode('signup'); setError(null); }}
            >
              Crear cuenta
            </button>
          </div>

          <div>
            <h1 style={{ fontSize: '1.35rem' }}>{mode === 'login' ? 'Entra con tu cuenta de PokeLocke' : 'Crear cuenta'}</h1>
            <p className="muted small" style={{ marginTop: 4 }}>
              {mode === 'login'
                ? 'Usa el mismo usuario y contraseña que en la app móvil y el launcher.'
                : 'Crea una cuenta compartida para PokeLocke y Hall of Fame.'}
            </p>
          </div>

          <form onSubmit={onSubmit} className="stack">
            <label>
              Usuario o correo electrónico
              <input
                type="text"
                required
                autoComplete="username"
                placeholder="Ej. freme o freme@pokelocke.com"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && <p role="alert" className="msg msg--error">{error}</p>}
            <button className="btn btn--primary btn--full" type="submit" disabled={sending}>
              {sending ? 'Conectando…' : mode === 'login' ? 'Entrar al Salón' : 'Crear cuenta'}
            </button>
          </form>

          <ThemeToggle />
        </div>
      </div>
    </section>
  );
}
