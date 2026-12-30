import { Link } from 'react-router-dom';
import { BrandCrest } from '../ui/Icons';

/** Las cuentas de PokeLocke acceden directamente sin código de invitación. */
export function Invite() {
  return (
    <section className="auth" style={{ gridTemplateColumns: '1fr' }}>
      <div className="auth__panel">
        <div className="auth__card">
          <div className="auth__brand">
            <span className="brand__badge" aria-hidden="true">
              <BrandCrest size={26} />
            </span>
            <div className="brand__text">
              <span className="brand__name">Acceso directo activo</span>
              <span className="brand__sub">Cuenta PokeLocke</span>
            </div>
          </div>
          <p className="muted small">
            Las cuentas de PokeLocke entran directamente a Hall of Fame sin necesidad de código de invitación.
          </p>
          <Link to="/" className="btn btn--primary btn--full">Ir al inicio</Link>
        </div>
      </div>
    </section>
  );
}
