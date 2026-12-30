import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { AuthProvider, useAuth } from './auth/AuthProvider';
import { startSync } from './sync/engine';
import { Shell } from './layout/Shell';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { Lockes } from './pages/Lockes';
import { NewLocke } from './pages/NewLocke';
import { LockeDetail } from './pages/LockeDetail';
import { Pokedex } from './pages/Pokedex';
import { PokedexDetail } from './pages/PokedexDetail';
import { Rankings } from './pages/Rankings';
import { Import } from './pages/Import';
import { NewEntry } from './pages/NewEntry';
import { EntryDetail } from './pages/EntryDetail';
import { EditEntry } from './pages/EditEntry';
import { LockeAwards } from './pages/LockeAwards';
import { LockeEvidence } from './pages/LockeEvidence';
import { Library } from './pages/Library';
import { ConflictResolver } from './pages/ConflictResolver';
import { LockePvp } from './pages/LockePvp';
import { LockeFiles } from './pages/LockeFiles';
import { Export } from './pages/Export';
import { HallOfFame } from './pages/HallOfFame';
import { HallList } from './pages/HallList';
import { Friends } from './pages/Friends';
import { FriendProfile } from './pages/FriendProfile';
import { Profile } from './pages/Profile';
import { OwnerOnly } from './domain/useOwner';
import { HallDoors } from './ui/HallDoors';

function Gate() {
  const { loading, session } = useAuth();
  useEffect(() => (session ? startSync() : undefined), [session]);

  if (loading) return <p className="splash" role="status">Cargando…</p>;
  if (!session) return <Login />;
  return (
    <>
      <HallDoors />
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
    <HashRouter>
      <ErrorBoundary>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </ErrorBoundary>
    </HashRouter>
  );
}
