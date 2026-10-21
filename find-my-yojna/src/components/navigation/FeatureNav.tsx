/**
 * Find My Yojna — Feature Tabs Navigation (FeatureNav.tsx)
 * Quick-switching feature bar with canonical Find My Yojna feature names and status badges.
 */

import { FEATURES } from '../../constants/brand';

export interface FeatureNavProps {
  currentFeature: string;
  onSelect: (featureKey: string) => void;
  unreadCount?: number;
  vaultPendingCount?: number;
}

const FEATURE_LIST = [
  { key: 'discover', name: FEATURES.DISCOVER.name, tagline: FEATURES.DISCOVER.tagline },
  { key: 'match', name: FEATURES.MATCH.name, tagline: FEATURES.MATCH.tagline },
  { key: 'trust-scan', name: FEATURES.TRUST_SCAN.name, tagline: FEATURES.TRUST_SCAN.tagline },
  { key: 'pulse', name: FEATURES.PULSE.name, tagline: FEATURES.PULSE.tagline },
  { key: 'vault', name: FEATURES.VAULT.name, tagline: FEATURES.VAULT.tagline },
  { key: 'signals', name: FEATURES.SIGNALS.name, tagline: FEATURES.SIGNALS.tagline },
  { key: 'track', name: FEATURES.TRACK.name, tagline: FEATURES.TRACK.tagline },
  { key: 'you', name: FEATURES.YOU.name, tagline: FEATURES.YOU.tagline },
];

export function FeatureNav({
  currentFeature,
  onSelect,
  unreadCount = 0,
  vaultPendingCount = 0,
}: FeatureNavProps) {
  return (
    <nav aria-label="Find My Yojna Features" style={{ overflowX: 'auto', padding: '0.5rem 0' }}>
      <div className="hs-row" style={{ flexWrap: 'nowrap', gap: '0.5rem' }}>
        {FEATURE_LIST.map((f) => {
          const isSelected = currentFeature === f.key;
          let badge: number | undefined;
          if (f.key === 'signals' && unreadCount > 0) badge = unreadCount;
          if (f.key === 'vault' && vaultPendingCount > 0) badge = vaultPendingCount;

          return (
            <button
              key={f.key}
              type="button"
              className={`hs-button ${isSelected ? '' : 'hs-button--secondary'}`}
              style={{
                borderRadius: 'var(--fmy-radius-lg)',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: isSelected ? 650 : 500,
                whiteSpace: 'nowrap',
              }}
              onClick={() => onSelect(f.key)}
              title={f.tagline}
            >
              <span>{f.name}</span>
              {badge !== undefined && (
                <span
                  style={{
                    background: isSelected ? 'rgba(255,255,255,0.3)' : 'var(--fmy-brand-primary)',
                    color: isSelected ? 'white' : 'white',
                    borderRadius: 999,
                    fontSize: '0.7rem',
                    padding: '0.1rem 0.4rem',
                    marginLeft: 6,
                    fontWeight: 700,
                  }}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default FeatureNav;
