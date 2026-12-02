import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useAuth } from '../auth/AuthProvider';
import { db, saveRow, softDelete } from '../db/local';
import { deleteSaveBlob, downloadSaveBlob, uploadSaveBlob } from '../lib/saveBlob';
import { Breadcrumbs } from '../ui/Breadcrumbs';
import { EmptyState } from '../ui/EmptyState';
import { DownloadIcon, FileIcon, PlusIcon, TrashIcon, UploadIcon } from '../ui/Icons';

const KIND_LABEL: Record<string, string> = {
  save: 'Archivo de partida (.sav/.dsv)',
  pokemon: 'Archivo de Pokémon (.pk6)',
  other: 'Otro archivo',
};

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function formatSize(bytes: unknown): string {
  const n = Number(bytes ?? 0);
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function LockeFiles() {
  const { id: lockeId = '' } = useParams<{ id: string }>();
  const { session } = useAuth();
  const me = session?.uid ?? null;

  const [newKind, setNewKind] = useState<'save' | 'pokemon' | 'other'>('save');
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [stageNote, setStageNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const data = useLiveQuery(async () => {
    const [locke, files] = await Promise.all([
      db.locke.get(lockeId),
      db.file_asset.filter((f) => f.locke_id === lockeId && !f.deleted_at).toArray(),
    ]);
    const sorted = [...files].sort((a, b) =>
      String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')),
    );
    return { locke: locke ?? null, files: sorted };
  }, [lockeId]);

  const files = data?.files ?? [];

  const uploadLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !lockeId || !me) return;
    setError(null);
    setOkMsg(null);
    setSaving(true);
    try {
      const buffer = await file.arrayBuffer();
      const sha = await sha256Hex(buffer);
      if (files.some((f) => f.sha256 === sha)) {
        setOkMsg('Ya existe una copia idéntica de este archivo (mismo SHA-256).');
        return;
      }

      const fileId = crypto.randomUUID();
      const uploaded = await uploadSaveBlob(me, fileId, buffer);

      const lower = file.name.toLowerCase();
      const kind: 'save' | 'pokemon' | 'other' =
        lower.endsWith('.pk6') || lower.endsWith('.pk7') || lower.endsWith('.pk8') || lower.endsWith('.pk9')
          ? 'pokemon'
          : lower.endsWith('.sav') || lower.endsWith('.dsv') || lower.endsWith('.sa1') || lower.endsWith('.sa2') || lower === 'main'
            ? 'save'
            : 'other';

      await saveRow('file_asset', fileId, {
        locke_id: lockeId,
        owner_id: me,
        entry_id: null,
        kind,
        storage_path: uploaded.path,
        download_url: null,
        original_name: file.name,
        size_bytes: file.size,
        compressed_bytes: uploaded.compressedBytes,
        sha256: sha,
        description: stageNote.trim() || null,
        visibility: 'private',
        created_at: new Date().toISOString(),
        version: 1,
      });
      setStageNote('');
      setOkMsg(`"${file.name}" guardado comprimido (${formatSize(uploaded.compressedBytes)}) en RTDB.`);
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const addExternalFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOkMsg(null);
    if (!lockeId) return;
    if (!newName.trim() || !newUrl.trim()) {
      setError('El nombre y la URL son obligatorios.');
      return;
    }
    setSaving(true);
    try {
      await saveRow('file_asset', crypto.randomUUID(), {
        locke_id: lockeId,
        owner_id: me,
        entry_id: null,
        kind: newKind,
        storage_path: newUrl.trim(),
        download_url: newUrl.trim(),
        original_name: newName.trim(),
        size_bytes: 0,
        sha256: null,
        description: newDescription.trim() || null,
        visibility: 'private',
        created_at: new Date().toISOString(),
        version: 1,
      });
      setNewName('');
      setNewUrl('');
      setNewDescription('');
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (f: (typeof files)[number]) => {
    setError(null);
    const ownerId = (f.owner_id as string | undefined) ?? me;
    if (!ownerId) return;
    setDownloadingId(f.id);
    try {
      await downloadSaveBlob(ownerId, f.id, String(f.original_name ?? 'partida.sav'));
    } catch (err: unknown) {
      setError(String((err as { message?: string })?.message ?? err));
    } finally {
      setDownloadingId(null);
    }
  };

  const delFile = async (f: (typeof files)[number]) => {
    if (!confirm('¿Eliminar este archivo de la lista?')) return;
    const isRtdb = String(f.storage_path ?? '').startsWith('rtdb:');
    if (isRtdb && me) {
      await deleteSaveBlob(me, f.id);
    }
    await softDelete('file_asset', f.id);
  };

  return (
    <section className="page">
      <Breadcrumbs
        items={[
          { label: 'Mis lockes', to: '/lockes' },
          { label: String(data?.locke?.title ?? 'Locke'), to: `/lockes/${lockeId}` },
          { label: 'Archivos' },
        ]}
      />

      <div className="page__head">
        <div className="page__title-group">
          <h1>Archivos de partida</h1>
          <p className="page__lead">
            Copias de `.sav` enviadas por LockeLauncher o subidas a mano (comprimidas con Gzip en RTDB · Plan Spark gratuito).
          </p>
        </div>
        <Link to={`/lockes/${lockeId}`} className="btn btn--secondary">Volver al locke</Link>
      </div>

      {error && <p role="alert" className="msg msg--error">{error}</p>}
      {okMsg && <p role="status" className="msg msg--ok">{okMsg}</p>}

      <div className="panel form">
        <h2 className="section-title">
          <UploadIcon size={18} />
          <span>Guardar copia de partida</span>
        </h2>
        <label>
          Etapa o nota (opcional)
          <input
            type="text"
            placeholder="Ej. Tras 4ª medalla · Antes de la Liga"
            value={stageNote}
            onChange={(e) => setStageNote(e.target.value)}
          />
        </label>
        <label>
          Seleccionar archivo (.sav, .dsv, .pk6 · máx. 2 MB)
          <input type="file" disabled={saving || !me} onChange={(e) => void uploadLocalFile(e)} />
        </label>
      </div>

      <details className="details-box">
        <summary>O añadir un enlace externo manual</summary>
        <form onSubmit={addExternalFile} className="stack" style={{ marginTop: 12 }}>
          <div className="form-grid">
            <label>
              Tipo
              <select value={newKind} onChange={(e) => setNewKind(e.target.value as 'save' | 'pokemon' | 'other')}>
                <option value="save">Archivo de partida</option>
                <option value="pokemon">Archivo de Pokémon</option>
                <option value="other">Otro archivo</option>
              </select>
            </label>
            <label>
              Nombre del archivo
              <input
                type="text"
                placeholder="ej. partida_final.sav"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
          </div>
          <label>
            URL del archivo
            <input
              type="url"
              placeholder="https://…"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
            />
          </label>
          <label>
            Descripción (opcional)
            <input
              type="text"
              placeholder="Notas sobre este archivo…"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
            />
          </label>
          <div>
            <button className="btn btn--primary btn--sm" type="submit" disabled={saving}>
              <PlusIcon size={14} />
              <span>{saving ? 'Guardando…' : 'Guardar enlace'}</span>
            </button>
          </div>
        </form>
      </details>

      <div className="section-head">
        <h2>Copias guardadas ({files.length})</h2>
      </div>
      {files.length === 0 ? (
        <EmptyState
          icon={<FileIcon size={24} />}
          title="No hay copias guardadas"
          description="Sube un .sav manualmente o juega desde LockeLauncher para que las etapas se respalden aquí automáticamente."
        />
      ) : (
        <ul className="list">
          {files.map((f) => {
            const isRtdb = String(f.storage_path ?? '').startsWith('rtdb:');
            const externalUrl = !isRtdb ? String(f.download_url ?? f.storage_path ?? '') : '';
            const size = formatSize(f.size_bytes);
            const compressed = formatSize(f.compressed_bytes);
            return (
              <li key={f.id} className="item">
                <div className="item__main">
                  <div className="actions">
                    <h3>{String(f.original_name)}</h3>
                    <span className="pill">{KIND_LABEL[String(f.kind)] ?? String(f.kind)}</span>
                    {size && <span className="pill">{size}{compressed ? ` (${compressed} gzip)` : ''}</span>}
                  </div>
                  <p className="muted small">
                    {[
                      f.description ? String(f.description) : null,
                      f.created_at ? new Date(String(f.created_at)).toLocaleString('es-ES') : null,
                      f.sha256 ? `SHA-256: ${String(f.sha256).slice(0, 10)}…` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <div className="actions">
                  {isRtdb ? (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      disabled={downloadingId === f.id}
                      onClick={() => void handleDownload(f)}
                    >
                      <DownloadIcon size={14} />
                      <span>{downloadingId === f.id ? 'Descargando…' : 'Descargar'}</span>
                    </button>
                  ) : externalUrl ? (
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--secondary btn--sm"
                    >
                      <DownloadIcon size={14} />
                      <span>Abrir</span>
                    </a>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    aria-label={`Eliminar ${String(f.original_name)}`}
                    onClick={() => void delFile(f)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
