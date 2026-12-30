import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { m } from 'motion/react';
import { useAuth } from '../auth/AuthProvider';
import { db, syncState, type SyncState } from '../db/local';
import { HOF_EASE } from '../ui/motion';
import {
  AlertIcon,
  BarChartIcon,
  BookOpenIcon,
  BrandCrest,
  CheckIcon,
  HomeIcon,
  LayersIcon,
  LogOutIcon,
  MoreIcon,
  SwordsIcon,
  SyncIcon,
  TrophyIcon,
  UserIcon,
  UsersIcon,
  WifiOffIcon,
  type IconProps,
} from '../ui/Icons';
import { ThemeToggle } from '../ui/useTheme';

interface NavItem {
  to: string;
  label: string;
  mobileLabel?: string;
  end?: boolean;
  Icon: (props: IconProps) => React.JSX.Element;
}

export const PRIMARY: NavItem[] = [
  { to: '/', label: 'Inicio', end: true, Icon: HomeIcon },
  { to: '/lockes', label: 'Mis lockes', mobileLabel: 'Lockes', Icon: SwordsIcon },
  { to: '/hall', label: 'Hall of Fame', mobileLabel: 'Hall', Icon: TrophyIcon },
  { to: '/pokedex', label: 'Pokédex', Icon: BookOpenIcon },
  { to: '/rankings', label: 'Rankings', Icon: BarChartIcon },
];

export const SECONDARY: NavItem[] = [
  { to: '/amigos', label: 'Amigos', Icon: UsersIcon },
  { to: '/biblioteca', label: 'Biblioteca', Icon: LayersIcon },
  { to: '/perfil', label: 'Perfil y ajustes', mobileLabel: 'Perfil', Icon: UserIcon },
];

const MOBILE_PRIMARY = PRIMARY.slice(0, 4);
const MOBILE_EXTRA = [PRIMARY[4], ...SECONDARY];

const SYNC_META: Record<SyncState, { text: string; shortText: string; Icon: (p: IconProps) => React.JSX.Element }> = {
  synced: { text: 'Todo sincronizado', shortText: 'Sincronizado', Icon: CheckIcon },
  pending: { text: 'Cambios pendientes', shortText: 'Pendiente', Icon: SyncIcon },
  error: { text: 'Error al sincronizar (reintentando)', shortText: 'Error sync', Icon: AlertIcon },
  offline: { text: 'Sin conexión (local)', shortText: 'Sin red', Icon: WifiOffIcon },
  conflict: { text: 'Hay conflictos por resolver', shortText: 'Conflictos', Icon: AlertIcon },
};

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function SyncChip({ compact = false }: { compact?: boolean }) {
  const online = useOnline();
  const state = useLiveQuery(() => syncState(), [online], 'synced' as SyncState);
  const { text, shortText, Icon } = SYNC_META[state];
  const label = compact ? shortText : text;

  if (state === 'conflict') {
    return (
      <Link to="/conflictos" className="sync" data-state={state} role="status">
        <Icon size={14} />
        <span>{label}</span>
      </Link>
    );
  }

  return (
    <p className="sync" data-state={state} role="status">
      <Icon size={14} />
      <span>{label}</span>
    </p>
  );
}

/** Cambios que el servidor rechazó por una regla (ya deshechos en local): se avisa una vez. */
export function RejectedBanner() {
  const msgs = useLiveQuery(
    async () => ((await db.meta.get('rejected'))?.value as string[] | undefined) ?? [],
    [],
    [] as string[],
  );
  if (msgs.length === 0) return null;
  return (
    <div className="banner" role="alert">
      <div>
        {msgs.map((m, i) => (
          <p key={i} className="small">{m}</p>
        ))}
      </div>
      <button type="button" className="btn btn--sm" onClick={() => void db.meta.delete('rejected')}>
        Entendido
      </button>
    </div>
  );
}

function initialsOf(name?: string | null): string {
  const clean = (name ?? '').trim();
  if (!clean) return 'HOF';
  const parts = clean.split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : clean.slice(0, 2).toUpperCase();
}

export function Shell() {
  const { profile, signOut } = useAuth();
  const [more, setMore] = useState(false);
  const location = useLocation();

  const renderLink = (item: NavItem, mobile = false, animatedSidebar = false) => {
    const { Icon } = item;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setMore(false)}
        className={({ isActive }: { isActive: boolean }) =>
          'nav__link' + (isActive ? (animatedSidebar ? ' is-active is-active--motion' : ' is-active') : '')
        }
      >
        {({ isActive }: { isActive: boolean }) => (
          <>
            {animatedSidebar && isActive && (
              <m.span
                layoutId="side-active-pill"
                className="nav__active-bg"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              >
                <span className="nav__active-bar" />
              </m.span>
            )}
            <Icon size={mobile ? 19 : 18} />
            <span>{mobile && item.mobileLabel ? item.mobileLabel : item.label}</span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="shell">
      <aside className="side" aria-label="Navegación principal">
        <Link to="/" className="brand">
          <span className="brand__badge" aria-hidden="true">
            <BrandCrest size={26} />
          </span>
          <span className="brand__text">
            <span className="brand__name">Hall of Fame</span>
            <span className="brand__sub">Nuzlocke Archive</span>
          </span>
        </Link>

        <nav className="side__nav">
          <p className="side__section-label">Archivo</p>
          {PRIMARY.map((item) => renderLink(item, false, true))}
          <hr />
          <p className="side__section-label">Comunidad</p>
          {SECONDARY.map((item) => renderLink(item, false, true))}
        </nav>

        <div className="side__foot">
          <SyncChip />
          <ThemeToggle />
          <div className="side__user">
            <span className="avatar" aria-hidden="true">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" />
              ) : (
                initialsOf(profile?.display_name ?? profile?.username)
              )}
            </span>
            <div className="side__user-info">
              <p className="side__user-name">{profile?.display_name ?? 'Entrenador'}</p>
              <p className="side__user-role">@{profile?.username ?? 'offline'}</p>
            </div>
            <button
              type="button"
              className="side__logout"
              onClick={() => void signOut()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOutIcon size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <Link to="/" className="brand" style={{ padding: 0, border: 0 }}>
            <span className="brand__badge brand__badge--sm" aria-hidden="true">
              <BrandCrest size={22} />
            </span>
            <span className="brand__name">Hall of Fame</span>
          </Link>
          <SyncChip compact />
        </header>
        <RejectedBanner />
        <m.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: HOF_EASE }}
        >
          <Outlet />
        </m.div>
      </div>

      {more && (
        <div
          className="sheet-backdrop"
          aria-hidden="true"
          onClick={() => setMore(false)}
        />
      )}

      {more && (
        <div className="sheet" role="menu" aria-label="Más opciones">
          <div className="sheet__section">
            {MOBILE_EXTRA.map((item) => renderLink(item))}
          </div>
          <div className="sheet__foot">
            <ThemeToggle />
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setMore(false);
                void signOut();
              }}
            >
              <LogOutIcon size={15} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      )}

      <nav className="bottom" aria-label="Navegación principal">
        {MOBILE_PRIMARY.map((item) => renderLink(item, true))}
        <button
          type="button"
          className={'nav__link' + (more ? ' is-active' : '')}
          aria-expanded={more}
          onClick={() => setMore((v) => !v)}
        >
          <MoreIcon size={19} />
          <span>Más</span>
        </button>
      </nav>
    </div>
  );
}
