import React, { useState } from 'react';
import type { LanguageCode } from '../../services/voice/types';
import { ALL_INDIAN_STATES } from '../../lib/profile-voice-normalizer';

export interface ConversationalQuestion {
  id: string;
  questionEn: string;
  questionHi: string;
  rationaleEn: string;
  rationaleHi: string;
  options?: Array<{ labelEn: string; labelHi: string; value: string }>;
  inputType?: 'select' | 'text' | 'number';
}

export interface RecognizedAnswerPreview {
  canonicalValue: string;
  displayLabelEn: string;
  displayLabelHi: string;
  fieldId: string;
}

export interface ConversationalQuestionCardProps {
  question: ConversationalQuestion;
  stepIndex: number;
  totalSteps: number;
  language: LanguageCode;
  recognizedAnswer?: RecognizedAnswerPreview | null;
  recognitionError?: string | null;
  onAnswer: (value: string) => void;
  onConfirmRecognized?: () => void;
  onRejectRecognized?: () => void;
  onSkip: () => void;
  onPause: () => void;
}

export const ConversationalQuestionCard: React.FC<ConversationalQuestionCardProps> = ({
  question,
  stepIndex,
  totalSteps,
  language,
  recognizedAnswer,
  recognitionError,
  onAnswer,
  onConfirmRecognized,
  onRejectRecognized,
  onSkip,
  onPause,
}) => {
  const [manualText, setManualText] = useState('');
  const [showManualDropdown, setShowManualDropdown] = useState(false);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualText.trim()) {
      onAnswer(manualText.trim());
      setManualText('');
    }
  };

  return (
    <div
      className="helios-question-card"
      data-testid={`question-card-${question.id}`}
      style={{
        width: '100%',
        maxWidth: '560px',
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
          margin: '0 0 1rem 0',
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

      {/* Recognized Voice Answer Preview (if currently recognized) */}
      {recognizedAnswer && recognizedAnswer.fieldId === question.id && (
        <div
          data-testid="recognized-answer-banner"
          style={{
            marginBottom: '1rem',
            padding: '0.85rem 1rem',
            background: '#F0FDF4',
            border: '1.5px solid #86EFAC',
            borderRadius: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase' }}>
              {language === 'hi' ? 'पहचाना गया उत्तर (आवाज़)' : 'Recognized Spoken Answer'}
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#14532D' }} data-testid="recognized-value">
              {language === 'hi' ? recognizedAnswer.displayLabelHi : recognizedAnswer.displayLabelEn}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {onConfirmRecognized && (
              <button
                type="button"
                data-testid="confirm-recognized-btn"
                onClick={onConfirmRecognized}
                style={{
                  padding: '0.45rem 0.85rem',
                  borderRadius: '0.5rem',
                  background: '#16A34A',
                  color: 'white',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {language === 'hi' ? 'पुष्टि करें ✓' : 'Confirm ✓'}
              </button>
            )}
            {onRejectRecognized && (
              <button
                type="button"
                data-testid="reject-recognized-btn"
                onClick={onRejectRecognized}
                style={{
                  padding: '0.45rem 0.65rem',
                  borderRadius: '0.5rem',
                  background: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {language === 'hi' ? 'बदलें ✕' : 'Retry ✕'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Recognition Error Notice (if uncertain or unparseable) */}
      {recognitionError && (
        <div
          data-testid="recognition-error-banner"
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '0.75rem',
            color: '#991B1B',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>⚠️</span>
          <span>{recognitionError}</span>
        </div>
      )}

      {/* Options Chips */}
      {question.options && question.options.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '1rem',
          }}
        >
          {question.options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              data-testid={`option-chip-${opt.value}`}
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

      {/* Dropdown Menu Alternative: Complete Indian States Selector for state field */}
      {question.id === 'state' && (
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>
              {language === 'hi' ? 'या सभी राज्यों की सूची से चुनें:' : 'Or select from all states:'}
            </span>
            <button
              type="button"
              onClick={() => setShowManualDropdown(!showManualDropdown)}
              style={{ background: 'none', border: 'none', color: '#16587B', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
            >
              {showManualDropdown ? (language === 'hi' ? 'छुपाएं' : 'Hide') : (language === 'hi' ? 'सूची दिखाएं' : 'Show list')}
            </button>
          </div>
          {showManualDropdown && (
            <select
              data-testid="state-dropdown-select"
              aria-label="Select State"
              onChange={(e) => {
                if (e.target.value) onAnswer(e.target.value);
              }}
              defaultValue=""
              style={{
                width: '100%',
                padding: '0.6rem 0.85rem',
                borderRadius: '0.5rem',
                border: '1.5px solid #CBD5E1',
                fontSize: '0.9rem',
                color: '#1E293B',
                background: 'white',
              }}
            >
              <option value="" disabled>
                {language === 'hi' ? '-- अपना राज्य चुनें --' : '-- Select your state --'}
              </option>
              {ALL_INDIAN_STATES.map((s) => (
                <option key={s.canonical} value={s.canonical}>
                  {s.canonical} {language === 'hi' && s.aliases[1] ? `(${s.aliases.find(a => /[\u0900-\u097F]/.test(a))})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Manual Text Fallback Form */}
      <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <input
          type="text"
          data-testid="manual-answer-input"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder={
            language === 'hi'
              ? 'या यहाँ टाइप करें (उदा. असम, 62 वर्ष...)'
              : 'Or type answer manually (e.g. Assam, 62...)'
          }
          style={{
            flex: 1,
            padding: '0.55rem 0.85rem',
            borderRadius: '0.5rem',
            border: '1px solid #CBD5E1',
            fontSize: '0.85rem',
          }}
        />
        <button
          type="submit"
          data-testid="manual-submit-btn"
          style={{
            padding: '0.55rem 1rem',
            borderRadius: '0.5rem',
            background: 'var(--fmy-color-slate-800, #1E293B)',
            color: 'white',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {language === 'hi' ? 'जमा करें' : 'Submit'}
        </button>
      </form>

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
          {language === 'hi' ? '🎙️ माइक में बोलें, टाइप करें या विकल्प चुनें' : '🎙️ Speak, type or select an option'}
        </span>
        <button
          type="button"
          data-testid="skip-question-btn"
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
