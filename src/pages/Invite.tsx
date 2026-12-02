import { Link } from 'react-router-dom';
import { TrophyIcon } from '../ui/Icons';

/** Las cuentas de pokelocke-orion acceden directamente sin código de invitación. */
export function Invite() {
  return (
    <section className="auth">
      <div className="auth__card">
        <div className="auth__brand">
          <span className="brand__badge" aria-hidden="true">
            <TrophyIcon size={18} />
          </span>
          <div className="brand__text">
            <span className="brand__name">Acceso directo activo</span>
            <span className="brand__sub">pokelocke-orion</span>
          </div>
        </div>
        <p className="muted small">
          Las cuentas de PokeLocke entran directamente a Hall of Fame sin necesidad de código de invitación.
        </p>
        <Link to="/" className="btn btn--primary btn--full">Ir al inicio</Link>
      </div>
    </section>
  );
}
