import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Component, lazy, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { startSync } from './sync/engine';
import { Shell } from './layout/Shell';
import { Login } from './pages/Login';
import { OwnerOnly } from './domain/useOwner';
import { HallDoors } from './ui/HallDoors';
import { MotionRoot } from './ui/motion';

// Code-splitting por rutas para acelerar la carga inicial en móvil y escritorio
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const Lockes = lazy(() => import('./pages/Lockes').then((m) => ({ default: m.Lockes })));
const NewLocke = lazy(() => import('./pages/NewLocke').then((m) => ({ default: m.NewLocke })));
const LockeDetail = lazy(() => import('./pages/LockeDetail').then((m) => ({ default: m.LockeDetail })));
const Pokedex = lazy(() => import('./pages/Pokedex').then((m) => ({ default: m.Pokedex })));
const PokedexDetail = lazy(() => import('./pages/PokedexDetail').then((m) => ({ default: m.PokedexDetail })));
const Rankings = lazy(() => import('./pages/Rankings').then((m) => ({ default: m.Rankings })));
const Import = lazy(() => import('./pages/Import').then((m) => ({ default: m.Import })));
const NewEntry = lazy(() => import('./pages/NewEntry').then((m) => ({ default: m.NewEntry })));
const EntryDetail = lazy(() => import('./pages/EntryDetail').then((m) => ({ default: m.EntryDetail })));
const EditEntry = lazy(() => import('./pages/EditEntry').then((m) => ({ default: m.EditEntry })));
const LockeAwards = lazy(() => import('./pages/LockeAwards').then((m) => ({ default: m.LockeAwards })));
const LockeEvidence = lazy(() => import('./pages/LockeEvidence').then((m) => ({ default: m.LockeEvidence })));
const Library = lazy(() => import('./pages/Library').then((m) => ({ default: m.Library })));
const ConflictResolver = lazy(() => import('./pages/ConflictResolver').then((m) => ({ default: m.ConflictResolver })));
const LockePvp = lazy(() => import('./pages/LockePvp').then((m) => ({ default: m.LockePvp })));
const LockeFiles = lazy(() => import('./pages/LockeFiles').then((m) => ({ default: m.LockeFiles })));
const Export = lazy(() => import('./pages/Export').then((m) => ({ default: m.Export })));
const HallOfFame = lazy(() => import('./pages/HallOfFame').then((m) => ({ default: m.HallOfFame })));
const HallList = lazy(() => import('./pages/HallList').then((m) => ({ default: m.HallList })));
const Friends = lazy(() => import('./pages/Friends').then((m) => ({ default: m.Friends })));
const FriendProfile = lazy(() => import('./pages/FriendProfile').then((m) => ({ default: m.FriendProfile })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));

function Gate() {
  const { loading, session } = useAuth();
  useEffect(() => (session ? startSync() : undefined), [session]);

  if (loading) return <p className="splash" role="status">Cargando…</p>;
  if (!session) return <Login />;
  return (
    <>
      <HallDoors />
      <Suspense fallback={<p className="splash" role="status">Cargando pantalla…</p>}>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="lockes" element={<Lockes />} />
            <Route path="lockes/nuevo" element={<NewLocke />} />
            <Route path="lockes/:id" element={<LockeDetail />} />
            <Route path="lockes/:id/importar" element={<OwnerOnly><Import /></OwnerOnly>} />
            <Route path="lockes/:id/reconocimientos" element={<OwnerOnly><LockeAwards /></OwnerOnly>} />
            <Route path="lockes/:id/pokemon/nuevo" element={<OwnerOnly><NewEntry /></OwnerOnly>} />
            <Route path="lockes/:id/pokemon/:entryId" element={<EntryDetail />} />
            <Route path="lockes/:id/pokemon/:entryId/editar" element={<OwnerOnly><EditEntry /></OwnerOnly>} />
            <Route path="lockes/:id/pokemon/:entryId/evidencias" element={<OwnerOnly><LockeEvidence /></OwnerOnly>} />
            <Route path="lockes/:id/pvp" element={<OwnerOnly><LockePvp /></OwnerOnly>} />
            <Route path="lockes/:id/archivos" element={<OwnerOnly><LockeFiles /></OwnerOnly>} />
            <Route path="hall" element={<HallList />} />
            <Route path="hall/:id" element={<HallOfFame />} />
            <Route path="pokedex" element={<Pokedex />} />
            <Route path="pokedex/:id" element={<PokedexDetail />} />
            <Route path="rankings" element={<Rankings />} />
            <Route path="amigos" element={<Friends />} />
            <Route path="amigos/:userId" element={<FriendProfile />} />
            <Route path="biblioteca" element={<Library />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="exportar" element={<Export />} />
            <Route path="conflictos" element={<ConflictResolver />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[HOF] Error en la interfaz:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <section className="page" style={{ padding: '2rem', maxWidth: 640, margin: '2rem auto' }}>
          <div className="panel">
            <h1>Algo falló al cargar esta pantalla</h1>
            <p className="msg msg--error" role="alert">
              {this.state.error.message || String(this.state.error)}
            </p>
            <div className="actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  this.setState({ error: null });
                  window.location.hash = '#/';
                }}
              >
                Volver al inicio
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => window.location.reload()}
              >
                Recargar aplicación
              </button>
            </div>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MotionRoot>
      <HashRouter>
        <ErrorBoundary>
          <AuthProvider>
            <Gate />
          </AuthProvider>
        </ErrorBoundary>
      </HashRouter>
    </MotionRoot>
  );
}
