import React from 'react';

export interface ContextualChecklistCardProps {
  schemeTitle: string;
  schemeTitleHi?: string;
  documents: string[];
  documentsHi?: string[];
  language: 'hi' | 'en';
  onClose: () => void;
}

export const ContextualChecklistCard: React.FC<ContextualChecklistCardProps> = ({
  schemeTitle,
  schemeTitleHi,
  documents,
  documentsHi,
  language,
  onClose,
}) => {
  const docsList = language === 'hi' && documentsHi && documentsHi.length > 0 ? documentsHi : documents;

  return (
    <div
      className="helios-checklist-card"
      style={{
        background: 'white',
        border: '1.5px solid var(--fmy-color-emerald-300, #6EE7B7)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 6px 20px rgba(16, 185, 129, 0.08)',
        animation: 'fmy-slide-in-up 0.25s ease-out',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
            📋 {language === 'hi' ? 'दस्तावेज़ चेकलिस्ट' : 'Required Documents Checklist'}
          </h3>
          <span style={{ fontSize: '0.8rem', color: 'var(--fmy-color-slate-500)' }}>
            {language === 'hi' && schemeTitleHi ? schemeTitleHi : schemeTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '1rem',
            cursor: 'pointer',
            color: 'var(--fmy-color-slate-400)',
          }}
          aria-label={language === 'hi' ? 'बंद करें' : 'Close checklist'}
        >
          ✕
        </button>
      </div>

      <div style={{ display: 'grid', gap: '0.5rem', marginBottom: '1rem' }}>
        {docsList.map((doc, idx) => (
          <label
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.6rem 0.85rem',
              background: 'var(--fmy-color-emerald-50, #ECFDF5)',
              borderRadius: '0.5rem',
              border: '1px solid var(--fmy-color-emerald-200, #A7F3D0)',
              fontSize: '0.85rem',
              color: 'var(--fmy-color-emerald-950, #064E3B)',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            <input type="checkbox" defaultChecked style={{ accentColor: '#10B981' }} />
            <span>{doc}</span>
          </label>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '0.4rem 0.9rem',
            borderRadius: '0.4rem',
            background: 'var(--fmy-color-slate-900)',
            color: 'white',
            border: 'none',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {language === 'hi' ? 'ठीक है' : 'Done'}
        </button>
      </div>
    </div>
  );
};
