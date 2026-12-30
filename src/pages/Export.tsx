import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db } from '../db/local';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { CheckIcon, DownloadIcon } from '../ui/Icons';

const EXPORT_TABLES = [
  { key: 'locke', label: 'Lockes' },
  { key: 'pokemon_entry', label: 'Fichas de Pokémon' },
  { key: 'award', label: 'Reconocimientos' },
  { key: 'category', label: 'Categorías' },
  { key: 'pvp_match', label: 'Combates PvP' },
  { key: 'file_asset', label: 'Archivos de partida' },
  { key: 'evidence', label: 'Evidencias' },
  { key: 'league_team_member', label: 'Equipos de la Liga' },
  { key: 'stage_snapshot', label: 'Etapas guardadas' },
  { key: 'friendship', label: 'Amistades' },
  { key: 'profile_cache', label: 'Perfiles cacheados' },
  { key: 'entry_version', label: 'Historial de versiones' },
] as const;

export function Export() {
  const { session } = useAuth();
  const me = session?.uid ?? null;
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const counts = useLiveQuery(async () => {
    const [lockes, entries, awards] = await Promise.all([
      db.locke.filter((r) => !r.deleted_at).count(),
      db.pokemon_entry.filter((r) => !r.deleted_at).count(),
      db.award.filter((r) => !r.deleted_at).count(),
    ]);
    return { lockes, entries, awards };
  }, []);

  const exportData = async () => {
    setError(null);
    setExporting(true);
    try {
      const data: Record<string, unknown[]> = {};
      for (const { key } of EXPORT_TABLES) {
        const rows = await db.table(key).toArray();
        data[key] = rows.filter((r: { deleted_at?: unknown }) => !r.deleted_at);
      }
      const exportObj = {
        exported_at: new Date().toISOString(),
        user_id: me,
        data,
      };
      const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hall-of-fame-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExported(true);
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="page page--narrow">
      <Breadcrumbs items={[{ label: 'Perfil', to: '/perfil' }, { label: 'Exportar datos' }]} />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Exportar Hall of Fame</h1>
          <p className="page__lead">
            Descarga una copia completa de tu base local en formato JSON para conservar un respaldo propio.
          </p>
        </div>
        <Link to="/perfil" className="btn btn--secondary">Volver al perfil</Link>
      </div>

      {counts && (
        <ul className="kpi-grid">
          <li className="kpi">
            <span className="kpi__label">Lockes</span>
            <strong className="kpi__value">{counts.lockes}</strong>
          </li>
          <li className="kpi">
            <span className="kpi__label">Pokémon</span>
            <strong className="kpi__value">{counts.entries}</strong>
          </li>
          <li className="kpi">
            <span className="kpi__label">Reconocimientos</span>
            <strong className="kpi__value">{counts.awards}</strong>
          </li>
        </ul>
      )}

      <div className="panel">
        <h2>¿Qué incluye la exportación?</h2>
        <ul className="muted small" style={{ margin: 0, paddingLeft: 20 }}>
          {EXPORT_TABLES.map((t) => (
            <li key={t.key}>{t.label}</li>
          ))}
        </ul>

        {error && <p role="alert" className="msg msg--error">{error}</p>}

        {exported ? (
          <div className="msg msg--ok" role="status">
            <CheckIcon size={16} style={{ marginRight: 6 }} />
            Exportación descargada correctamente.
          </div>
        ) : (
          <div>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void exportData()}
              disabled={exporting}
            >
              <DownloadIcon size={16} />
              <span>{exporting ? 'Exportando…' : 'Descargar copia de seguridad JSON'}</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
