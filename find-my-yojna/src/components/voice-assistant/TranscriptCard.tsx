import React, { useState, useEffect } from 'react';
import type { VoiceError } from '../../services/voice/types';

export interface TranscriptCardProps {
  transcript: string;
  isInterim: boolean;
  error: VoiceError | null;
  onCorrect: (correctedText: string) => void;
  onSubmit: (text: string) => void;
  onClear: () => void;
  language: 'hi' | 'en';
}

export const TranscriptCard: React.FC<TranscriptCardProps> = ({
  transcript,
  isInterim,
  error,
  onCorrect,
  onSubmit,
  onClear,
  language,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(transcript);

  useEffect(() => {
    setEditText(transcript);
  }, [transcript]);

  if (error) {
    return (
      <div
        role="alert"
        style={{
          width: '100%',
          maxWidth: '540px',
          background: '#FEF2F2',
          border: '1px solid #FECACA',
          borderRadius: '1rem',
          padding: '0.85rem 1.1rem',
          color: '#991B1B',
          fontSize: '0.875rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 2px 4px rgba(239, 68, 68, 0.08)',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontWeight: 600 }}>{language === 'hi' ? error.messageHi : error.message}</p>
        </div>
      </div>
    );
  }

  if (!transcript && !isInterim) {
    return null;
  }

  const handleSaveCorrection = () => {
    const trimmed = editText.trim();
    if (trimmed) {
      onCorrect(trimmed);
      onSubmit(trimmed);
    }
    setIsEditing(false);
  };

  return (
    <div
      className="helios-transcript-card"
      style={{
        width: '100%',
        maxWidth: '540px',
        background: 'white',
        border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
        borderRadius: '1rem',
        padding: '0.9rem 1.15rem',
        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
        transition: 'all 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: isInterim ? 'var(--fmy-color-emerald-600, #059669)' : 'var(--fmy-color-slate-500, #64748B)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          {isInterim && (
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: '#10B981',
                animation: 'fmy-pulse-subtle 1s infinite',
              }}
            />
          )}
          {isInterim
            ? (language === 'hi' ? 'आप बोल रहे हैं...' : 'Transcribing live...')
            : (language === 'hi' ? 'आपकी बात' : 'Heard speech')}
        </span>

        {!isInterim && (
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.75rem',
                color: 'var(--fmy-color-sky-700, #0369A1)',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: '2px 6px',
                borderRadius: '4px',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
              {isEditing ? (language === 'hi' ? 'रद्द करें' : 'Cancel') : (language === 'hi' ? 'सुधारें' : 'Edit')}
            </button>
            <button
              type="button"
              onClick={onClear}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.75rem',
                color: 'var(--fmy-color-slate-400, #94A3B8)',
                padding: '2px 4px',
              }}
              title={language === 'hi' ? 'हटाएं' : 'Clear'}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {isEditing ? (
        <div style={{ marginTop: '0.4rem' }}>
          <input
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveCorrection();
            }}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '0.5rem',
              border: '1.5px solid var(--fmy-color-sky-500, #0EA5E9)',
              fontSize: '0.95rem',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
              outline: 'none',
            }}
            autoFocus
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              onClick={handleSaveCorrection}
              style={{
                padding: '0.35rem 0.85rem',
                borderRadius: '0.4rem',
                background: 'var(--fmy-color-sky-600, #0284C7)',
                color: 'white',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {language === 'hi' ? 'पुष्टि करें और भेजें' : 'Confirm & Send'}
            </button>
          </div>
        </div>
      ) : (
        <p
          style={{
            margin: 0,
            fontSize: '1.05rem',
            lineHeight: 1.4,
            color: 'var(--fmy-color-slate-800, #1E293B)',
            fontWeight: 500,
            fontStyle: isInterim ? 'italic' : 'normal',
          }}
        >
          "{transcript}"
        </p>
      )}
    </div>
  );
};
