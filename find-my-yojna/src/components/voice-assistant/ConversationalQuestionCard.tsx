import React from 'react';

export interface ConversationalQuestion {
  id: string;
  questionEn: string;
  questionHi: string;
  rationaleEn: string;
  rationaleHi: string;
  options?: Array<{ labelEn: string; labelHi: string; value: string }>;
  inputType?: 'select' | 'text' | 'number';
}

export interface ConversationalQuestionCardProps {
  question: ConversationalQuestion;
  stepIndex: number;
  totalSteps: number;
  language: 'hi' | 'en';
  onAnswer: (value: string) => void;
  onSkip: () => void;
  onPause: () => void;
}

export const ConversationalQuestionCard: React.FC<ConversationalQuestionCardProps> = ({
  question,
  stepIndex,
  totalSteps,
  language,
  onAnswer,
  onSkip,
  onPause,
}) => {
  return (
    <div
      className="helios-question-card"
      style={{
        width: '100%',
        maxWidth: '540px',
        background: 'white',
        border: '1.5px solid var(--fmy-color-lavender-300, #A9D0AF)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 8px 24px rgba(23, 63, 43, 0.08)',
        animation: 'fmy-slide-in-up 0.3s cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      {/* Progress header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--fmy-color-lavender-700, #27653F)',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {language === 'hi'
            ? `प्रश्न ${stepIndex + 1} का ${totalSteps}`
            : `Question ${stepIndex + 1} of ${totalSteps}`}
        </span>
        <button
          type="button"
          onClick={onPause}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '0.75rem',
            color: 'var(--fmy-color-slate-500, #64748B)',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          {language === 'hi' ? 'रोकें और सहेजें' : 'Save & Pause'}
        </button>
      </div>

      {/* Main Question */}
      <h2
        style={{
          margin: '0 0 0.5rem 0',
          fontSize: '1.25rem',
          fontWeight: 700,
          color: 'var(--fmy-color-slate-900, #0F172A)',
          lineHeight: 1.35,
        }}
      >
        {language === 'hi' ? question.questionHi : question.questionEn}
      </h2>

      {/* Rationale explanation */}
      <p
        style={{
          margin: '0 0 1.15rem 0',
          fontSize: '0.825rem',
          color: 'var(--fmy-color-slate-500, #64748B)',
          lineHeight: 1.4,
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>{language === 'hi' ? question.rationaleHi : question.rationaleEn}</span>
      </p>

      {/* Options Chips */}
      {question.options && question.options.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '1.25rem',
          }}
        >
          {question.options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onAnswer(opt.value)}
              style={{
                padding: '0.55rem 0.95rem',
                borderRadius: '9999px',
                background: 'var(--fmy-color-slate-50, #F8FAFC)',
                border: '1.5px solid var(--fmy-color-slate-200, #E2E8F0)',
                color: 'var(--fmy-color-slate-800, #1E293B)',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--fmy-color-lavender-500, #4F9B66)';
                e.currentTarget.style.background = 'var(--fmy-color-lavender-50, #F1F8F1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--fmy-color-slate-200, #E2E8F0)';
                e.currentTarget.style.background = 'var(--fmy-color-slate-50, #F8FAFC)';
              }}
            >
              {language === 'hi' ? opt.labelHi : opt.labelEn}
            </button>
          ))}
        </div>
      )}

      {/* Footer controls: Skip or Speak */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid var(--fmy-color-slate-100, #F1F5F9)',
          paddingTop: '0.75rem',
        }}
      >
        <span style={{ fontSize: '0.8rem', color: 'var(--fmy-color-slate-400, #94A3B8)' }}>
          {language === 'hi' ? 'उत्तर बोलें या विकल्प चुनें' : 'Speak or tap an option'}
        </span>
        <button
          type="button"
          onClick={onSkip}
          style={{
            padding: '0.35rem 0.75rem',
            borderRadius: '0.375rem',
            background: 'none',
            border: 'none',
            color: 'var(--fmy-color-slate-500, #64748B)',
            fontWeight: 600,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          {language === 'hi' ? 'यह छोड़ें →' : 'Skip this →'}
        </button>
      </div>
    </div>
  );
};
