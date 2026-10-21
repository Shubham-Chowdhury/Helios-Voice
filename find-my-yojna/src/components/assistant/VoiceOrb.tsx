import React from 'react';
import type { VoiceState } from '../../services/voice/types';

export interface VoiceOrbProps {
  state: VoiceState;
  onClick: () => void;
  size?: number;
  language?: 'hi' | 'en';
  disabled?: boolean;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  onClick,
  size = 140,
  language = 'hi',
  disabled = false,
}) => {
  const getStatusLabel = () => {
    switch (state) {
      case 'listening':
        return language === 'hi' ? 'सुन रहा हूँ... बोलिए' : 'Listening... Speak now';
      case 'processing':
        return language === 'hi' ? 'समझ रहा हूँ...' : 'Processing...';
      case 'speaking':
        return language === 'hi' ? 'बोल रहा हूँ (रोकने के लिए टैप करें)' : 'Speaking (Tap to interrupt)';
      case 'error':
        return language === 'hi' ? 'पुनः प्रयास करने के लिए टैप करें' : 'Tap to retry';
      case 'idle':
      default:
        return language === 'hi' ? 'बोलने के लिए टैप करें' : 'Tap to speak';
    }
  };

  const getAriaLabel = () => {
    switch (state) {
      case 'listening':
        return language === 'hi' ? 'माइक्रोफ़ोन सक्रिय है, बोलिए' : 'Microphone active, listening';
      case 'processing':
        return language === 'hi' ? 'योजनाओं का विश्लेषण हो रहा है' : 'Analyzing schemes';
      case 'speaking':
        return language === 'hi' ? 'सहायक बोल रहा है' : 'Assistant speaking';
      case 'error':
        return language === 'hi' ? 'त्रुटि हुई' : 'Error state';
      default:
        return language === 'hi' ? 'बोलने के लिए क्लिक करें' : 'Click to start speaking';
    }
  };

  return (
    <div className="helios-voice-orb-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
      <button
        type="button"
        className={`helios-voice-orb-button helios-voice-orb--${state}`}
        onClick={onClick}
        disabled={disabled}
        aria-label={getAriaLabel()}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          position: 'relative',
          cursor: disabled ? 'not-allowed' : 'pointer',
          border: 'none',
          padding: 0,
          background: 'none',
          outline: 'none',
          transition: 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {/* Outer ambient glow rings */}
        <div
          className={`helios-orb-glow-ring ${state === 'listening' ? 'helios-orb-pulse-active' : ''}`}
          style={{
            position: 'absolute',
            inset: '-12px',
            borderRadius: '50%',
            background: state === 'listening'
              ? 'radial-gradient(circle, rgba(16, 185, 129, 0.45) 0%, rgba(14, 165, 233, 0.1) 70%, transparent 100%)'
              : state === 'speaking'
              ? 'radial-gradient(circle, rgba(14, 165, 233, 0.45) 0%, rgba(99, 102, 241, 0.15) 70%, transparent 100%)'
              : state === 'error'
              ? 'radial-gradient(circle, rgba(239, 68, 68, 0.35) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(53, 127, 80, 0.25) 0%, transparent 70%)',
            filter: 'blur(8px)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Secondary ripple wave when listening */}
        {state === 'listening' && (
          <div
            className="helios-orb-ripple"
            style={{
              position: 'absolute',
              inset: '-24px',
              borderRadius: '50%',
              border: '2px solid rgba(16, 185, 129, 0.6)',
              animation: 'fmy-scale-out 1.6s infinite ease-out',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />
        )}

        {/* Main 3D Sphere Core */}
        <div
          className={`helios-orb-core helios-orb-core--${state}`}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: state === 'error'
              ? 'linear-gradient(135deg, #EF4444 0%, #B91C1C 60%, #7F1D1D 100%)'
              : state === 'listening'
              ? 'linear-gradient(135deg, #10B981 0%, #059669 45%, #047857 100%)'
              : state === 'speaking'
              ? 'linear-gradient(135deg, #38BDF8 0%, #0284C7 50%, #1E3A8A 100%)'
              : state === 'processing'
              ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 50%, #B45309 100%)'
              : 'linear-gradient(135deg, #357F50 0%, #27653F 50%, #173F2B 100%)',
            boxShadow: state === 'listening'
              ? '0 0 35px rgba(16, 185, 129, 0.6), inset 0 2px 6px rgba(255, 255, 255, 0.6), inset 0 -4px 10px rgba(0, 0, 0, 0.4)'
              : state === 'speaking'
              ? '0 0 35px rgba(14, 165, 233, 0.6), inset 0 2px 6px rgba(255, 255, 255, 0.6), inset 0 -4px 10px rgba(0, 0, 0, 0.4)'
              : '0 10px 25px rgba(23, 63, 43, 0.35), inset 0 2px 6px rgba(255, 255, 255, 0.5), inset 0 -4px 10px rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            zIndex: 2,
            transition: 'all 0.3s ease',
          }}
        >
          {/* Internal light reflection highlight */}
          <div
            style={{
              position: 'absolute',
              top: '8%',
              left: '18%',
              width: '35%',
              height: '25%',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.65) 0%, transparent 80%)',
              transform: 'rotate(-30deg)',
              pointerEvents: 'none',
            }}
          />

          {/* Dynamic icon / waveform */}
          {state === 'listening' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '36px', zIndex: 3 }}>
              <span className="helios-wave-bar" style={{ animationDelay: '0ms' }} />
              <span className="helios-wave-bar" style={{ animationDelay: '150ms' }} />
              <span className="helios-wave-bar" style={{ animationDelay: '300ms' }} />
              <span className="helios-wave-bar" style={{ animationDelay: '100ms' }} />
              <span className="helios-wave-bar" style={{ animationDelay: '250ms' }} />
            </div>
          ) : state === 'speaking' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '36px', zIndex: 3 }}>
              <span className="helios-wave-bar helios-wave-bar--speaking" style={{ animationDelay: '0ms' }} />
              <span className="helios-wave-bar helios-wave-bar--speaking" style={{ animationDelay: '200ms' }} />
              <span className="helios-wave-bar helios-wave-bar--speaking" style={{ animationDelay: '400ms' }} />
              <span className="helios-wave-bar helios-wave-bar--speaking" style={{ animationDelay: '150ms' }} />
            </div>
          ) : state === 'processing' ? (
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animation: 'fmy-spin 1.2s linear infinite', zIndex: 3 }}
            >
              <line x1="12" y1="2" x2="12" y2="6" />
              <line x1="12" y1="18" x2="12" y2="22" />
              <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
              <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
              <line x1="2" y1="12" x2="6" y2="12" />
              <line x1="18" y1="12" x2="22" y2="12" />
              <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
              <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
            </svg>
          ) : state === 'error' ? (
            <svg
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ zIndex: 3 }}
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          ) : (
            // Idle Microphone icon
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ zIndex: 3, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}
            >
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          )}
        </div>
      </button>

      {/* Pill status badge */}
      <div
        className={`helios-voice-status-badge helios-voice-status--${state}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 16px',
          borderRadius: '9999px',
          fontSize: '0.875rem',
          fontWeight: 600,
          background: state === 'listening'
            ? 'var(--fmy-color-emerald-50)'
            : state === 'speaking'
            ? 'var(--fmy-color-sky-50)'
            : state === 'error'
            ? '#FEF2F2'
            : 'var(--fmy-color-lavender-50)',
          color: state === 'listening'
            ? 'var(--fmy-color-emerald-700)'
            : state === 'speaking'
            ? 'var(--fmy-color-sky-700)'
            : state === 'error'
            ? '#B91C1C'
            : 'var(--fmy-color-lavender-800)',
          border: '1px solid',
          borderColor: state === 'listening'
            ? 'var(--fmy-color-emerald-200, #A7F3D0)'
            : state === 'speaking'
            ? 'var(--fmy-color-sky-200)'
            : state === 'error'
            ? '#FECACA'
            : 'var(--fmy-color-lavender-200)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          transition: 'all 0.2s ease',
        }}
      >
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: state === 'listening'
              ? '#10B981'
              : state === 'speaking'
              ? '#0284C7'
              : state === 'error'
              ? '#EF4444'
              : '#357F50',
            animation: (state === 'listening' || state === 'speaking') ? 'fmy-pulse-subtle 1s infinite' : 'none',
          }}
        />
        <span>{getStatusLabel()}</span>
      </div>
    </div>
  );
};
