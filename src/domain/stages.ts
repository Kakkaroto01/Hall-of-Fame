/**
 * Orden cronológico oficial de las etapas de una aventura:
 * - Gimnasios: un combate PvP cada 2 medallas, seguido de Liga Pokémon y Combate Final.
 * - 7.ª Generación (Alola): Dominantes por isla, Kahuna y un combate tras cada Kahuna.
 */
const CANONICAL_STAGE_ORDER: string[] = [
  'etapa inicial',
  // Gimnasios + combates cada 2 medallas
  '1ª medalla', '2ª medalla', '1º combate',
  '3ª medalla', '4ª medalla', '2º combate',
  '5ª medalla', '6ª medalla', '3º combate',
  '7ª medalla', '8ª medalla', '4º combate',
  // 7.ª Gen (Alola): Dominantes + Kahuna + combate tras cada Kahuna
  '1º dominante', '1º kahuna',
  '2º dominante', '3º dominante', '4º dominante', '2º kahuna',
  '5º dominante', '6º dominante', '3º kahuna',
  '7º dominante', '4º kahuna',
  // Recta final
  'liga pokémon', '5º combate', 'combate final',
];

export function stageOrderIndex(label?: string | null): number {
  if (!label) return 9999;
  const clean = label.trim().toLowerCase();
  const exact = CANONICAL_STAGE_ORDER.indexOf(clean);
  if (exact >= 0) return exact;
  // Etapas automáticas tipo "Medalla 3"
  const m = clean.match(/medalla\s*(\d+)/);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 8) return CANONICAL_STAGE_ORDER.indexOf(`${n}ª medalla`);
  }
  return 5000;
}
