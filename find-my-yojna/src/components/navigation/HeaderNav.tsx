/**
 * Find My Yojna — Header Navigation (HeaderNav.tsx)
 * Global header with product branding, core feature links, Nova assistant trigger, and user profile summary.
 */

import type { ReactNode } from 'react';
import { BRAND_NAME, AI_ASSISTANT_NAME } from '../../constants/brand';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  icon?: string;
  badgeCount?: number;
  isActive?: boolean;
}

export interface HeaderNavProps {
  activeFeature?: string;
  onSelectFeature?: (featureId: string) => void;
  onOpenNova?: () => void;
  unreadSignalsCount?: number;
  userName?: string;
  userAvatar?: string;
  actions?: ReactNode;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
  { id: 'discover', label: 'Discover', icon: 'compass' },
  { id: 'match', label: 'Match', icon: 'scan-check' },
  { id: 'trust-scan', label: 'TrustScan', icon: 'shield-check' },
  { id: 'pulse', label: 'Pulse', icon: 'activity' },
  { id: 'vault', label: 'Vault', icon: 'files' },
  { id: 'signals', label: 'Signals', icon: 'bell' },
  { id: 'track', label: 'Track', icon: 'route' },
  { id: 'you', label: 'You', icon: 'user-round' },
];

export function HeaderNav({
  activeFeature = 'discover',
  onSelectFeature,
  onOpenNova,
  unreadSignalsCount = 0,
  userName = 'Citizen',
  userAvatar,
  actions,
}: HeaderNavProps) {
  return (
    <header className="hs-glass hs-row" style={{ justifyContent: 'space-between', padding: '0.75rem 1.5rem', borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0 }}>
      {/* Brand Identity */}
      <div className="hs-row" style={{ gap: '0.75rem' }}>
        <a href="#/" className="hs-row" style={{ gap: '0.5rem', textDecoration: 'none', color: 'inherit' }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'var(--fmy-gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 800,
              fontSize: '1rem',
              boxShadow: 'var(--fmy-shadow-sm)',
            }}
          >
            F
          </div>
          <div>
            <span style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.02em', display: 'block', lineHeight: 1.1 }}>
              {BRAND_NAME}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--hs-color-muted)', fontWeight: 500 }}>
              AI Welfare Discovery
            </span>
          </div>
        </a>
      </div>

      {/* Feature Navigation Links */}
      <nav aria-label="Main features" className="hs-row" style={{ gap: '0.25rem' }}>
        {DEFAULT_NAV_ITEMS.map((item) => {
          const isActive = activeFeature === item.id;
          const showBadge = item.id === 'signals' && unreadSignalsCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              className={`hs-button ${isActive ? '' : 'hs-button--tertiary'}`}
              style={{
                padding: '0.4rem 0.85rem',
                minHeight: '2.25rem',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                border: isActive ? 'none' : '1px solid transparent',
                position: 'relative',
              }}
              onClick={() => onSelectFeature?.(item.id)}
            >
              <span>{item.label}</span>
              {showBadge && (
                <span
                  style={{
                    marginLeft: 4,
                    background: 'var(--fmy-color-rose-500)',
                    color: 'white',
                    borderRadius: 999,
                    fontSize: '0.65rem',
                    padding: '0.1rem 0.35rem',
                    fontWeight: 700,
                  }}
                >
                  {unreadSignalsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Nova Assistant Trigger & Citizen Profile */}
      <div className="hs-row" style={{ gap: '0.75rem' }}>
        {onOpenNova && (
          <button
            type="button"
            className="hs-button"
            style={{
              background: 'var(--fmy-gradient-brand)',
              boxShadow: 'var(--fmy-shadow-glow-brand)',
              padding: '0.45rem 1rem',
              minHeight: '2.25rem',
              fontSize: '0.875rem',
            }}
            onClick={onOpenNova}
            aria-label={`Ask ${AI_ASSISTANT_NAME} AI assistant`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            <span>{AI_ASSISTANT_NAME}</span>
          </button>
        )}

        {actions}

        {/* Profile Avatar */}
        <div className="hs-row" style={{ gap: '0.5rem' }}>
          {userAvatar ? (
            <img className="hs-avatar" style={{ width: '2rem', height: '2rem' }} src={userAvatar} alt="" />
          ) : (
            <span
              className="hs-avatar"
              style={{
                width: '2.1rem',
                height: '2.1rem',
                fontSize: '0.8rem',
                background: 'var(--fmy-brand-primary-light)',
                color: 'var(--fmy-brand-primary)',
              }}
              aria-hidden="true"
            >
              {userName.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

export default HeaderNav;
