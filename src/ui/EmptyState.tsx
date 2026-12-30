import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state__emblem" aria-hidden="true">
        <svg className="empty-state__ring" viewBox="0 0 88 88" fill="none">
          <circle cx="44" cy="44" r="41" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="5 5" />
          <path d="M8 44h22m28 0h22" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="empty-state__icon">{icon}</div>
      </div>
      <h3 className="empty-state__title">{title}</h3>
      {description && <p className="empty-state__desc">{description}</p>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
