import React, { useState } from 'react';
import type { LanguageCode } from '../../services/voice/types';

export interface VoiceSchemeAnnouncementProps {
  schemeName: string;
  schemeNameHi?: string;
  category: string;
  categoryHi?: string;
  spokenExplanation: string;
  officialUrl?: string;
  isPlaying: boolean;
  isMuted: boolean;
  hasAudioError: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  onToggleMute: () => void;
  onRetry: () => void;
  language: LanguageCode;
}

export const VoiceSchemeAnnouncementCard: React.FC<VoiceSchemeAnnouncementProps> = ({
  schemeName,
  schemeNameHi,
  category,
  categoryHi,
  spokenExplanation,
  officialUrl,
  isPlaying,
  isMuted,
  hasAudioError,
  onPlay,
  onPause,
  onReplay,
  onToggleMute,
  onRetry,
  language,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);

  const displayName = language === 'hi' ? (schemeNameHi || schemeName) : schemeName;
  const displayCategory = language === 'hi' ? (categoryHi || category) : category;

  return (
    <div
      role="region"
      aria-label={`योजना उद्घोषणा: ${displayName}`}
      style={{
        width: '100%',
        background: '#FFFFFF',
        borderRadius: '1rem',
        border: '1.5px solid #10B981',
        boxShadow: '0 4px 14px rgba(16, 185, 129, 0.12)',
        padding: '1rem 1.25rem',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
      }}
    >
      {/* Compact Scheme Heading Only */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#059669',
              background: '#ECFDF5',
              padding: '0.2rem 0.5rem',
              borderRadius: '9999px',
              marginBottom: '0.35rem',
            }}
          >
            {displayCategory}
          </span>
          <h3
            style={{
              margin: 0,
              fontSize: '1.05rem',
              fontWeight: 700,
              color: '#0F172A',
              lineHeight: 1.3,
            }}
          >
            {language === 'hi' ? `योजना: ${displayName}` : `Scheme: ${displayName}`}
          </h3>
        </div>

        {/* Potential Match Badge */}
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            color: '#15803D',
            background: '#DCFCE7',
            padding: '0.25rem 0.5rem',
            borderRadius: '0.375rem',
            whiteSpace: 'nowrap',
          }}
        >
          {language === 'hi' ? 'संभावित पात्र' : 'Potentially Eligible'}
        </span>
      </div>

      {/* Audio Playback & Control Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#F8FAFC',
          borderRadius: '0.75rem',
          padding: '0.6rem 0.85rem',
          border: '1px solid #E2E8F0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Play/Pause */}
          <button
            type="button"
            onClick={isPlaying ? onPause : onPlay}
            aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
            style={{
              width: '2.25rem',
              height: '2.25rem',
              borderRadius: '50%',
              background: isPlaying ? '#EF4444' : '#10B981',
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
            }}
          >
            {isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </button>

          {/* Replay */}
          <button
            type="button"
            onClick={onReplay}
            title={language === 'hi' ? 'दोबारा सुनें' : 'Replay audio'}
            aria-label={language === 'hi' ? 'दोबारा सुनें' : 'Replay audio'}
            style={{
              padding: '0.35rem 0.65rem',
              borderRadius: '0.375rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#334155',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>{language === 'hi' ? 'दोबारा सुनें' : 'Replay'}</span>
          </button>

          {/* Mute */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title={isMuted ? 'Unmute' : 'Mute'}
            style={{
              padding: '0.35rem 0.55rem',
              borderRadius: '0.375rem',
              fontSize: '0.75rem',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: isMuted ? '#94A3B8' : '#0284C7',
              cursor: 'pointer',
            }}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>

        {/* Live Speaking Indicator */}
        {isPlaying && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                width: '0.5rem',
                height: '0.5rem',
                borderRadius: '50%',
                background: '#10B981',
                animation: 'pulse 1.2s infinite',
              }}
            />
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669' }}>
              {language === 'hi' ? 'आवाज़ में बोला जा रहा है...' : 'Speaking...'}
            </span>
          </div>
        )}
      </div>

      {/* Failure Recovery Notice if audio failed */}
      {hasAudioError && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '0.5rem',
            padding: '0.5rem 0.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: '#991B1B',
          }}
        >
          <span>
            {language === 'hi'
              ? 'आवाज़ प्ले करने में समस्या आई। ब्राउज़र अनुमतियों की जांच करें।'
              : 'Audio playback failed. Please check browser permissions.'}
          </span>
          <button
            type="button"
            onClick={onRetry}
            style={{
              background: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '0.25rem',
              padding: '0.2rem 0.5rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {language === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      )}

      {/* Official portal source link & accessibility toggle */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: '#64748B',
          paddingTop: '0.25rem',
          borderTop: '1px dashed #E2E8F0',
        }}
      >
        {officialUrl ? (
          <a
            href={officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: '#0284C7',
              textDecoration: 'none',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
            }}
          >
            <span>{language === 'hi' ? 'सत्यापित आधिकारिक पोर्टल' : 'Official Portal'}</span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        ) : <span />}

        {/* Accessibility transcript toggle */}
        <button
          type="button"
          onClick={() => setShowTranscript(prev => !prev)}
          style={{
            background: 'none',
            border: 'none',
            color: '#64748B',
            fontSize: '0.7rem',
            textDecoration: 'underline',
            cursor: 'pointer',
          }}
        >
          {showTranscript
            ? (language === 'hi' ? 'पाठ छुपाएं' : 'Hide text')
            : (language === 'hi' ? 'अभिगम्यता पाठ देखें' : 'Show accessibility text')}
        </button>
      </div>

      {/* Collapsible Transcript only for accessibility */}
      {showTranscript && (
        <div
          style={{
            background: '#F1F5F9',
            borderRadius: '0.5rem',
            padding: '0.65rem',
            fontSize: '0.8rem',
            color: '#334155',
            lineHeight: 1.4,
          }}
        >
          {spokenExplanation}
        </div>
      )}
    </div>
  );
};
