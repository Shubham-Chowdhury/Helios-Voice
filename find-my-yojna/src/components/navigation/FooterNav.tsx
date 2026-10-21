/**
 * Find My Yojna — Footer Navigation (FooterNav.tsx)
 * Platform disclaimer, verified government portal links, privacy policies, and citizen support.
 */

import { BRAND_NAME } from '../../constants/brand';

export interface FooterNavProps {
  onLanguageChange?: (langCode: string) => void;
  currentLanguage?: string;
}

export function FooterNav({ onLanguageChange, currentLanguage = 'en' }: FooterNavProps) {
  return (
    <footer
      style={{
        marginTop: '3rem',
        borderTop: 'var(--hs-border)',
        padding: '2.5rem 1.5rem',
        background: 'var(--hs-color-canvas)',
        color: 'var(--hs-color-muted)',
        fontSize: '0.85rem',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gap: '2rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2rem' }}>
          {/* Brand & Purpose */}
          <div>
            <strong style={{ color: 'var(--hs-color-ink)', fontSize: '1rem', display: 'block', marginBottom: '0.5rem' }}>
              {BRAND_NAME}
            </strong>
            <p className="hs-copy" style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
              AI-powered citizen platform assisting Indian citizens in discovering, verifying, and tracking central and state welfare initiatives.
            </p>
          </div>

          {/* Core Features */}
          <div>
            <strong style={{ color: 'var(--hs-color-ink)', display: 'block', marginBottom: '0.5rem' }}>
              Platform Features
            </strong>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.4rem' }}>
              <li><a href="#/discover" style={{ color: 'inherit' }}>Discover Schemes</a></li>
              <li><a href="#/match" style={{ color: 'inherit' }}>Eligibility Match</a></li>
              <li><a href="#/trust-scan" style={{ color: 'inherit' }}>TrustScan Verification</a></li>
              <li><a href="#/pulse" style={{ color: 'inherit' }}>Pulse Real-time Updates</a></li>
              <li><a href="#/vault" style={{ color: 'inherit' }}>Vault Document Manager</a></li>
              <li><a href="#/track" style={{ color: 'inherit' }}>Track Applications</a></li>
            </ul>
          </div>

          {/* Official Source Transparency */}
          <div>
            <strong style={{ color: 'var(--hs-color-ink)', display: 'block', marginBottom: '0.5rem' }}>
              Authoritative Portals
            </strong>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.4rem' }}>
              <li><a href="https://india.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>National Portal of India</a></li>
              <li><a href="https://myscheme.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>myScheme Portal</a></li>
              <li><a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>National Cyber Crime Portal</a></li>
              <li><a href="https://dbtbharat.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>DBT Bharat</a></li>
            </ul>
          </div>

          {/* Privacy & Safeguards */}
          <div>
            <strong style={{ color: 'var(--hs-color-ink)', display: 'block', marginBottom: '0.5rem' }}>
              Citizen Privacy
            </strong>
            <p style={{ fontSize: '0.8rem', lineHeight: 1.4, margin: '0 0 0.75rem 0' }}>
              Find My Yojna never requests Aadhaar numbers, OTPs, or bank account credentials. All evaluations are voluntary.
            </p>
            {onLanguageChange && (
              <div className="hs-row" style={{ gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem' }}>Language:</span>
                <button
                  type="button"
                  style={{
                    background: currentLanguage === 'hi' ? 'var(--hs-color-primary)' : 'transparent',
                    color: currentLanguage === 'hi' ? 'white' : 'inherit',
                    border: '1px solid var(--hs-color-border)',
                    borderRadius: 4,
                    padding: '0.1rem 0.4rem',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                  }}
                  onClick={() => onLanguageChange('hi')}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  style={{
                    background: currentLanguage === 'en' ? 'var(--hs-color-primary)' : 'transparent',
                    color: currentLanguage === 'en' ? 'white' : 'inherit',
                    border: '1px solid var(--hs-color-border)',
                    borderRadius: 4,
                    padding: '0.1rem 0.4rem',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                  }}
                  onClick={() => onLanguageChange('en')}
                >
                  English
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--fmy-border-subtle)', paddingTop: '1.25rem', textAlign: 'center', fontSize: '0.8rem' }}>
          <p style={{ margin: 0 }}>
            Find My Yojna is an independent discovery assistance tool. Always verify final guidelines and submit applications exclusively on authentic .gov.in portals.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default FooterNav;
