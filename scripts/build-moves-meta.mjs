import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../src/catalog/data');
const en = JSON.parse(fs.readFileSync(path.join(dataDir, 'names.en.json'), 'utf8'));

function norm(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const CAT = {
  Physical: 'P',
  Special: 'S',
  Status: 'T',
};

const res = await fetch('https://play.pokemonshowdown.com/data/moves.json');
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const sdMoves = await res.json();

const byKey = new Map();
for (const [id, m] of Object.entries(sdMoves)) {
  if (!m || typeof m !== 'object') continue;
  byKey.set(id, m);
  if (m.name) byKey.set(norm(m.name), m);
}

const meta = en.moves.map((name, idx) => {
  if (idx === 0 || !name) return null;
  const k = norm(name);
  const found = byKey.get(k);
  if (!found || !found.type) return null;
  return [String(found.type).toLowerCase(), CAT[found.category] ?? 'T'];
});

const matched = meta.filter(Boolean).length;
fs.writeFileSync(path.join(dataDir, 'moveMeta.json'), JSON.stringify(meta));
console.log(`moveMeta.json generado: ${matched}/${en.moves.length - 1} movimientos emparejados.`);
