import type { ReactNode } from 'react';

export interface NotificationCardProps {
  title: string;
  description: string;
  date?: string;
  unread?: boolean;
  onDismiss?: () => void;
  action?: ReactNode;
}

export function NotificationCard({
  title,
  description,
  date,
  unread,
  onDismiss,
  action,
}: NotificationCardProps) {
  return (
    <article className={`hs-card hs-notification ${unread ? 'hs-notification--unread' : ''}`}>
      <div className="hs-row" style={{ justifyContent: 'space-between' }}>
        <h2 className="hs-title">{title}</h2>
        {onDismiss && (
          <button type="button" className="hs-icon-button" aria-label="Dismiss notification" onClick={onDismiss}>
            ✕
          </button>
        )}
      </div>
      <p className="hs-copy">{description}</p>
      {date && <time className="hs-help">{date}</time>}
      {action}
    </article>
  );
}

export interface AlertCardProps {
  type?: 'warning' | 'deadline' | 'info';
  title: string;
  subtitle: string;
  onClick?: () => void;
  icon?: ReactNode;
}

export function AlertCard({
  type = 'warning',
  title,
  subtitle,
  onClick,
  icon,
}: AlertCardProps) {
  const isDeadline = type === 'deadline';
  const defaultIcon = isDeadline ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
  );
  const iconBg = isDeadline ? '#FFE4E6' : '#FEF3C7';
  const iconColor = isDeadline ? '#BE123C' : '#B45309';

  return (
    <div
      className={`hs-alert-card ${isDeadline ? 'hs-alert-card--deadline' : 'hs-alert-card--warning'}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick?.();
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: '50%',
          background: iconBg,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.1rem',
          flexShrink: 0,
        }}
      >
        {icon ?? defaultIcon}
      </div>
      <div className="hs-grow">
        <strong style={{ fontSize: '0.95rem', display: 'block', lineHeight: 1.2 }}>
          {title}
        </strong>
        <span style={{ fontSize: '0.8rem', opacity: 0.85 }}>
          {subtitle}
        </span>
      </div>
      {onClick && <span style={{ fontSize: '1rem', fontWeight: 700 }}>→</span>}
    </div>
  );
}
