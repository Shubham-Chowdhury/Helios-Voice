import React from 'react';

export interface ContextualSchemeData {
  id: string;
  name: string;
  nameHi: string;
  category: string;
  categoryHi: string;
  ministry: string;
  matchRationeEn: string;
  matchRationeHi: string;
  benefitHighlightEn: string;
  benefitHighlightHi: string;
  missingRequirements?: string[];
  missingRequirementsHi?: string[];
  requiredDocuments: string[];
  officialUrl: string;
  isEligible?: boolean;
}

export interface ContextualSchemeCardProps {
  scheme: ContextualSchemeData;
  language: 'hi' | 'en';
  onRequestChecklist: (scheme: ContextualSchemeData) => void;
}

export const ContextualSchemeCard: React.FC<ContextualSchemeCardProps> = ({
  scheme,
  language,
  onRequestChecklist,
}) => {
  return (
    <article
      className="helios-contextual-scheme-card"
      style={{
        background: 'white',
        border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
        transition: 'transform 0.2s, box-shadow 0.2s',
      }}
    >
      {/* Top Header & Category */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div>
          <span
            style={{
              display: 'inline-block',
              padding: '0.2rem 0.55rem',
              borderRadius: '9999px',
              fontSize: '0.725rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              background: 'var(--fmy-color-lavender-50, #F1F8F1)',
              color: 'var(--fmy-color-lavender-800, #1D4F33)',
              marginBottom: '0.35rem',
            }}
          >
            {language === 'hi' ? scheme.categoryHi : scheme.category}
          </span>
          <h3
            style={{
              margin: 0,
              fontSize: '1.15rem',
              fontWeight: 800,
              color: 'var(--fmy-color-slate-900, #0F172A)',
              lineHeight: 1.3,
            }}
          >
            {language === 'hi' ? scheme.nameHi : scheme.name}
          </h3>
          <span style={{ fontSize: '0.775rem', color: 'var(--fmy-color-slate-500)' }}>
            {scheme.ministry}
          </span>
        </div>

        {/* Verification badge */}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            fontSize: '0.725rem',
            fontWeight: 700,
            background: 'var(--fmy-color-emerald-50, #ECFDF5)',
            color: 'var(--fmy-color-emerald-700, #047857)',
            border: '1px solid var(--fmy-color-emerald-200, #A7F3D0)',
            borderRadius: '9999px',
            padding: '2px 8px',
            flexShrink: 0,
          }}
        >
          ✓ {language === 'hi' ? 'सत्यापित' : 'VERIFIED'}
        </span>
      </div>

      {/* Rationale: Why it matches */}
      <div
        style={{
          background: 'var(--fmy-color-sky-25, #F8FAFC)',
          borderLeft: '3px solid var(--fmy-color-sky-500, #0EA5E9)',
          padding: '0.55rem 0.75rem',
          borderRadius: '0 0.5rem 0.5rem 0',
          fontSize: '0.825rem',
          color: 'var(--fmy-color-slate-700, #334155)',
        }}
      >
        <strong>{language === 'hi' ? 'मैच का कारण: ' : 'Why it matches: '}</strong>
        {language === 'hi' ? scheme.matchRationeHi : scheme.matchRationeEn}
      </div>

      {/* Direct Benefit Highlight */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
        <span style={{ fontSize: '1.1rem' }}>💰</span>
        <div>
          <strong style={{ color: 'var(--fmy-color-lavender-900, #173F2B)' }}>
            {language === 'hi' ? 'मुख्य लाभ: ' : 'Verified Benefit: '}
          </strong>
          <span style={{ color: 'var(--fmy-color-slate-700)' }}>
            {language === 'hi' ? scheme.benefitHighlightHi : scheme.benefitHighlightEn}
          </span>
        </div>
      </div>

      {/* Missing Requirements alert if any */}
      {scheme.missingRequirements && scheme.missingRequirements.length > 0 && (
        <div
          style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderRadius: '0.5rem',
            padding: '0.5rem 0.75rem',
            fontSize: '0.8rem',
            color: '#92400E',
          }}
        >
          <strong>{language === 'hi' ? 'अतिरिक्त आवश्यक जानकारी: ' : 'Pending Information: '}</strong>
          {(language === 'hi' && scheme.missingRequirementsHi
            ? scheme.missingRequirementsHi
            : scheme.missingRequirements
          ).join(', ')}
        </div>
      )}

      {/* Actions: Request Checklist & Official Link */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid var(--fmy-color-slate-100, #F1F5F9)',
          paddingTop: '0.75rem',
          marginTop: '0.25rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <button
          type="button"
          onClick={() => onRequestChecklist(scheme)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '0.5rem',
            background: 'var(--fmy-color-lavender-50, #F1F8F1)',
            border: '1px solid var(--fmy-color-lavender-300, #A9D0AF)',
            color: 'var(--fmy-color-lavender-900, #173F2B)',
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          📋 {language === 'hi' ? 'दस्तावेज़ चेकलिस्ट देखें' : 'Document Checklist'}
        </button>

        <a
          href={scheme.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.45rem 0.85rem',
            borderRadius: '0.5rem',
            background: 'var(--fmy-color-slate-900, #0F172A)',
            color: 'white',
            fontSize: '0.8rem',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <span>{language === 'hi' ? 'आधिकारिक पोर्टल खोलें' : 'Official Portal'}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </article>
  );
};
