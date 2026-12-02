import { TYPE_NAME_ES, typeSolidFor } from './typeStyle';

export function TypeBadge({ type }: { type: string }) {
  const key = type.toLowerCase();
  const label = TYPE_NAME_ES[key] ?? type;
  return (
    <span className="type-badge" style={{ ['--type-color' as string]: typeSolidFor(key) }}>
      <span className="type-badge__dot" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
