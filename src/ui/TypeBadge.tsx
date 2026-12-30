import { TYPE_NAME_ES, typeSolidFor } from './typeStyle';
import { TypeIcon } from './TypeIcon';

export function TypeBadge({ type }: { type: string }) {
  const key = type.toLowerCase();
  const label = TYPE_NAME_ES[key] ?? type;
  return (
    <span className="type-badge" style={{ ['--type-color' as string]: typeSolidFor(key) }}>
      <TypeIcon type={key} size={17} />
      <span>{label}</span>
    </span>
  );
}
