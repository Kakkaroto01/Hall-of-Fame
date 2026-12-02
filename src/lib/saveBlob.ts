import { getFirebaseRtdb, rtdbGet, rtdbRef, rtdbRemove, rtdbSet } from './firebase';

/** Límite razonable (2 MB sin comprimir) para mantener el consumo bajo en RTDB Spark. */
export const MAX_SAVE_BYTES = 2 * 1024 * 1024;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function gzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  await writer.write(new Uint8Array(bytes));
  await writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function gunzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  await writer.write(new Uint8Array(bytes));
  await writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Sube un binario (.sav / .pk6) comprimido con Gzip + Base64 a `/hof/save_blob/{uid}/{fileId}`.
 * Se almacena separado de `file_asset` para que la lista no descargue los binarios hasta pulsar Descargar.
 */
export async function uploadSaveBlob(
  uid: string,
  fileId: string,
  buffer: ArrayBuffer,
): Promise<{ path: string; compressedBytes: number; encoding: 'gzip+base64' | 'base64' }> {
  if (buffer.byteLength > MAX_SAVE_BYTES) {
    throw new Error('El archivo supera el límite de 2 MB para almacenamiento en RTDB (plan Spark).');
  }
  const raw = new Uint8Array(buffer);
  let payloadBytes: Uint8Array = raw;
  let encoding: 'gzip+base64' | 'base64' = 'base64';

  if (typeof CompressionStream !== 'undefined') {
    payloadBytes = await gzipBytes(raw);
    encoding = 'gzip+base64';
  }

  const data = bytesToBase64(payloadBytes);
  const rtdb = getFirebaseRtdb();
  const path = `rtdb:hof/save_blob/${uid}/${fileId}`;
  await rtdbSet(rtdbRef(rtdb, `hof/save_blob/${uid}/${fileId}`), {
    encoding,
    data,
    compressed_bytes: payloadBytes.byteLength,
    updated_at: new Date().toISOString(),
  });
  return { path, compressedBytes: payloadBytes.byteLength, encoding };
}

/** Descarga bajo demanda un binario desde `/hof/save_blob/{uid}/{fileId}` y dispara la descarga en el navegador. */
export async function downloadSaveBlob(uid: string, fileId: string, filename: string): Promise<void> {
  const rtdb = getFirebaseRtdb();
  const snap = await rtdbGet(rtdbRef(rtdb, `hof/save_blob/${uid}/${fileId}`));
  if (!snap.exists()) {
    throw new Error('No se encontró el archivo binario en la base de datos.');
  }
  const val = snap.val() as { encoding?: string; data?: string };
  if (!val?.data) throw new Error('El archivo guardado está vacío o dañado.');

  let bytes = base64ToBytes(val.data);
  if (val.encoding === 'gzip+base64') {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tu navegador no soporta descompresión Gzip nativa.');
    }
    bytes = await gunzipBytes(bytes);
  }

  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'partida.sav';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function deleteSaveBlob(uid: string, fileId: string): Promise<void> {
  const rtdb = getFirebaseRtdb();
  await rtdbRemove(rtdbRef(rtdb, `hof/save_blob/${uid}/${fileId}`)).catch(() => undefined);
}
