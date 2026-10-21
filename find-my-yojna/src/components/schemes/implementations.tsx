import type { ReactNode } from 'react';

export interface SchemeCardProps {
  title: string;
  summary: string;
  benefit?: string;
  deadline?: string;
  imageUrl?: string;
  badgeLabel?: string;
  onSelect?: () => void;
  actionLabel?: string;
}

export function SchemeCard({
  title,
  summary,
  benefit,
  deadline,
  imageUrl,
  badgeLabel,
  onSelect,
  actionLabel = 'View Details →',
}: SchemeCardProps) {
  return (
    <article className="hs-card hs-scheme-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflow: 'hidden' }}>
      {imageUrl ? (
        <div style={{ margin: '-1.5rem -1.5rem 0.5rem -1.5rem', height: 140, overflow: 'hidden', position: 'relative', background: '#F1F5F9' }}>
          <img
            src={imageUrl}
            alt={title}
            onError={(e) => {
              // Graceful fallback to tinted SVG graphic on error
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.parentElement) {
                e.currentTarget.parentElement.innerHTML = `
                  <div style="width:100%;height:100%;background:linear-gradient(135deg, #F1F8F1 0%, #CDE5D0 100%);display:flex;align-items:center;justify-content:center;color:#27653F;">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><line x1="9" y1="14" x2="9" y2="17"/><line x1="15" y1="14" x2="15" y2="17"/></svg>
                  </div>
                `;
              }
            }}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {badgeLabel && (
            <span
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                background: 'rgba(255, 255, 255, 0.95)',
                color: '#B45309',
                borderRadius: 999,
                padding: '0.2rem 0.65rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                boxShadow: 'var(--fmy-shadow-sm)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> {badgeLabel}
            </span>
          )}
        </div>
      ) : null}

      <div>
        <h2 className="hs-title" style={{ fontSize: '1.15rem' }}>{title}</h2>
        <p className="hs-copy" style={{ fontSize: '0.875rem' }}>{summary}</p>
      </div>

      {benefit && <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--fmy-brand-primary)' }}>{benefit}</p>}
      {deadline && <p className="hs-help" style={{ fontSize: '0.8rem' }}>Deadline: {deadline}</p>}

      {onSelect && (
        <button
          type="button"
          className="hs-button hs-button--secondary"
          style={{ marginTop: 'auto', alignSelf: 'flex-start', padding: '0.4rem 1rem', fontSize: '0.875rem' }}
          onClick={onSelect}
        >
          {actionLabel}
        </button>
      )}
    </article>
  );
}

export interface SchemeBenefitsProps {
  benefits: Array<string | { title: string; description?: string }>;
}

export function SchemeBenefits({ benefits }: SchemeBenefitsProps) {
  return (
    <ul className="hs-list">
      {benefits.map((item, i) => (
        <li key={typeof item === 'string' ? item : `${item.title}-${i}`} className="hs-benefit">
          {typeof item === 'string' ? (
            item
          ) : (
            <>
              <strong>{item.title}</strong>
              {item.description && <p className="hs-copy">{item.description}</p>}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

export interface EligibilityBadgeProps {
  status: 'eligible' | 'ineligible' | 'review';
  label?: string;
}

export function EligibilityBadge({ status, label }: EligibilityBadgeProps) {
  const tone = status === 'eligible' ? 'success' : status === 'ineligible' ? 'danger' : 'warning';
  return <span className={`hs-badge hs-badge--${tone}`}>{label ?? status}</span>;
}

export interface EligibilityBreakdownProps {
  items: Array<{ label: string; status: 'eligible' | 'ineligible' | 'review'; detail?: string }>;
}

export function EligibilityBreakdown({ items }: EligibilityBreakdownProps) {
  return (
    <ul className="hs-list">
      {items.map((item) => (
        <li key={item.label} className="hs-breakdown-row">
          <span>
            <strong>{item.label}</strong>
            {item.detail && <small className="hs-help">{item.detail}</small>}
          </span>
          <EligibilityBadge status={item.status} />
        </li>
      ))}
    </ul>
  );
}

export interface EligibilityChecklistProps {
  items: Array<{ id: string; label: string; checked: boolean }>;
  onChange?: (id: string, checked: boolean) => void;
}

export function EligibilityChecklist({ items, onChange }: EligibilityChecklistProps) {
  return (
    <ul className="hs-list">
      {items.map((item) => (
        <li key={item.id}>
          <label className="hs-choice">
            <input
              type="checkbox"
              checked={item.checked}
              disabled={!onChange}
              onChange={(event) => onChange?.(item.id, event.target.checked)}
            />
            <span>{item.label}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export interface SchemeDeadlineCardProps {
  title: string;
  deadline: string;
  description?: string;
  urgent?: boolean;
}

export function SchemeDeadlineCard({ title, deadline, description, urgent }: SchemeDeadlineCardProps) {
  return (
    <article className={`hs-card ${urgent ? 'hs-deadline-urgent' : ''}`}>
      <h2 className="hs-title">{title}</h2>
      <time className="hs-deadline" dateTime={deadline}>{deadline}</time>
      {description && <p className="hs-copy">{description}</p>}
    </article>
  );
}

export interface SchemeUpdateCardProps {
  title: string;
  date: string;
  description: string;
  status?: string;
  action?: ReactNode;
}

export function SchemeUpdateCard({ title, date, description, status, action }: SchemeUpdateCardProps) {
  return (
    <article className="hs-card">
      <div className="hs-row" style={{ justifyContent: 'space-between' }}>
        <h2 className="hs-title">{title}</h2>
        {status && <span className="hs-badge">{status}</span>}
      </div>
      <time className="hs-help">{date}</time>
      <p className="hs-copy">{description}</p>
      {action}
    </article>
  );
}

/* =========================================================================
 * Reference Board Features: FeatureCard, EligibilityHeroCard, InfoCard
 * ========================================================================= */
export interface FeatureCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  colorTone?: 'purple' | 'green' | 'blue' | 'rose' | 'amber';
  onClick?: () => void;
}

export function FeatureCard({
  title,
  subtitle,
  icon,
  colorTone = 'purple',
  onClick,
}: FeatureCardProps) {
  const tones: Record<string, { bg: string; color: string }> = {
    purple: { bg: '#E6F2E8', color: '#27653F' },
    green: { bg: '#ECFDF5', color: '#059669' },
    blue: { bg: '#F0F9FF', color: '#0284C7' },
    rose: { bg: '#FFF1F2', color: '#E11D48' },
    amber: { bg: '#FFFBEB', color: '#D97706' },
  };

  const currentTone = tones[colorTone] || tones.purple;

  return (
    <div
      className="hs-feature-card"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick?.();
      }}
    >
      <div
        className="hs-feature-icon-circle"
        style={{ background: currentTone.bg, color: currentTone.color, fontSize: '1.25rem' }}
      >
        {icon ?? '✦'}
      </div>
      <strong style={{ fontSize: '0.95rem', color: 'var(--hs-color-ink)', lineHeight: 1.2 }}>
        {title}
      </strong>
      {subtitle && (
        <span style={{ fontSize: '0.75rem', color: 'var(--hs-color-muted)' }}>
          {subtitle}
        </span>
      )}
    </div>
  );
}

export interface EligibilityHeroCardProps {
  title?: string;
  description?: string;
  buttonLabel?: string;
  onCheckEligibility?: () => void;
  icon?: ReactNode;
}

export function EligibilityHeroCard({
  title = 'Check Your Eligibility',
  description = 'Know if you are eligible for any government scheme.',
  buttonLabel = 'Check Now',
  onCheckEligibility,
  icon,
}: EligibilityHeroCardProps) {
  return (
    <div
      className="hs-card"
      style={{
        background: 'linear-gradient(135deg, #FFFFFF 0%, #FAF8FF 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1.5rem',
        padding: '1.5rem',
      }}
    >
      <div className="hs-stack" style={{ gap: '0.5rem' }}>
        <h2 className="hs-title" style={{ fontSize: '1.25rem' }}>{title}</h2>
        <p className="hs-copy" style={{ fontSize: '0.875rem' }}>{description}</p>
        {onCheckEligibility && (
          <button
            type="button"
            className="hs-button"
            style={{ alignSelf: 'flex-start', marginTop: '0.5rem', padding: '0.5rem 1.25rem', fontSize: '0.875rem' }}
            onClick={onCheckEligibility}
          >
            {buttonLabel}
          </button>
        )}
      </div>

      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          background: 'var(--fmy-color-lavender-50)',
          border: '1px solid var(--fmy-color-lavender-200)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '2rem',
          flexShrink: 0,
        }}
      >
        {icon ?? (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="m9 14 2 2 4-4" />
          </svg>
        )}
      </div>
    </div>
  );
}

export interface InfoCardProps {
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
}

export function InfoCard({
  title = "You're eligible!",
  subtitle = 'for this scheme',
  icon,
}: InfoCardProps) {
  return (
    <div className="hs-info-card">
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          background: '#0284C7',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem',
          fontWeight: 700,
        }}
      >
        {icon ?? 'i'}
      </div>
      <strong style={{ fontSize: '1.15rem', color: '#0369A1', lineHeight: 1.2 }}>{title}</strong>
      <span style={{ fontSize: '0.85rem', color: '#0284C7' }}>{subtitle}</span>
    </div>
  );
}
