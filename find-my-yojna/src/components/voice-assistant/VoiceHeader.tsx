import React from 'react';
import type { LanguageCode } from '../../services/voice/types';

export interface VoiceHeaderProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  isSoundEnabled: boolean;
  onToggleSound: () => void;
  onResetConversation: () => void;
  onOpenProfile: () => void;
  profileCompletedCount: number;
  onOpenAdminKnowledge?: () => void;
  onOpenMySchemes?: () => void;
  trackedSchemesCount?: number;
}


export const VoiceHeader: React.FC<VoiceHeaderProps> = ({
  language,
  onLanguageChange,
  isSoundEnabled,
  onToggleSound,
  onResetConversation,
  onOpenProfile,
  profileCompletedCount,
  onOpenAdminKnowledge,
  onOpenMySchemes,
  trackedSchemesCount,
}) => {
  return (
    <header
      className="helios-voice-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.85rem 1.25rem',
        background: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div
          style={{
            width: '2rem',
            height: '2rem',
            borderRadius: '0.5rem',
            background: 'linear-gradient(135deg, #10B981 0%, #0284C7 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 800,
            fontSize: '1rem',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
          }}
          aria-hidden="true"
        >
          H
        </div>
        <div>
          <span
            style={{
              fontWeight: 800,
              fontSize: '1.05rem',
              letterSpacing: '-0.02em',
              color: 'var(--fmy-color-slate-900, #0F172A)',
              display: 'block',
              lineHeight: 1.1,
            }}
          >
            HELIOS
          </span>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--fmy-color-lavender-700, #27653F)',
            }}
          >
            {language === 'hi' ? 'आवाज़ सहायक' : 'Voice Assistant'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {/* Profile Attributes Capsule */}
        <button
          type="button"
          onClick={onOpenProfile}
          title={language === 'hi' ? 'प्रोफ़ाइल जानकारी देखें या बदलें' : 'View or edit profile'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.35rem 0.65rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            background: 'var(--fmy-color-slate-100, #F1F5F9)',
            border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
            color: 'var(--fmy-color-slate-700, #334155)',
            cursor: 'pointer',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <span>{profileCompletedCount > 0 ? `${profileCompletedCount} ${language === 'hi' ? 'विवरण' : 'fields'}` : (language === 'hi' ? 'प्रोफ़ाइल' : 'Profile')}</span>
        </button>

        {/* My Tracked Schemes Capsule */}
        <button
          type="button"
          onClick={onOpenMySchemes}
          title={language === 'hi' ? 'मेरी ट्रैक की गई योजनाएं' : 'View My Tracked Schemes'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.35rem 0.65rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            background: trackedSchemesCount && trackedSchemesCount > 0 ? '#ECFDF5' : 'var(--fmy-color-slate-100, #F1F5F9)',
            border: trackedSchemesCount && trackedSchemesCount > 0 ? '1px solid #A7F3D0' : '1px solid var(--fmy-color-slate-200, #E2E8F0)',
            color: trackedSchemesCount && trackedSchemesCount > 0 ? '#047857' : 'var(--fmy-color-slate-700, #334155)',
            cursor: 'pointer',
          }}
        >
          <span>📋</span>
          <span>
            {language === 'hi' ? 'मेरी योजनाएं' : 'My Schemes'}
            {trackedSchemesCount && trackedSchemesCount > 0 ? ` (${trackedSchemesCount})` : ''}
          </span>
        </button>


        {/* Visible 3-way Language Selector: Hindi, Hinglish, English */}
        <div
          role="radiogroup"
          aria-label="Voice language selector"
          style={{
            display: 'inline-flex',
            background: 'var(--fmy-color-slate-100, #F1F5F9)',
            borderRadius: '9999px',
            padding: '2px',
            border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
            gap: '2px',
          }}
        >
          <button
            type="button"
            role="radio"
            aria-checked={language === 'hi'}
            onClick={() => onLanguageChange('hi')}
            style={{
              padding: '0.25rem 0.55rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: language === 'hi' ? 700 : 500,
              background: language === 'hi' ? '#10B981' : 'transparent',
              color: language === 'hi' ? '#FFFFFF' : 'var(--fmy-color-slate-700, #334155)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            हिन्दी
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={language === 'hinglish'}
            onClick={() => onLanguageChange('hinglish')}
            style={{
              padding: '0.25rem 0.55rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: language === 'hinglish' ? 700 : 500,
              background: language === 'hinglish' ? '#10B981' : 'transparent',
              color: language === 'hinglish' ? '#FFFFFF' : 'var(--fmy-color-slate-700, #334155)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Hinglish
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={language === 'en'}
            onClick={() => onLanguageChange('en')}
            style={{
              padding: '0.25rem 0.55rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: language === 'en' ? 700 : 500,
              background: language === 'en' ? '#10B981' : 'transparent',
              color: language === 'en' ? '#FFFFFF' : 'var(--fmy-color-slate-700, #334155)',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            English
          </button>
        </div>

        {/* Audio Sound Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={isSoundEnabled ? 'Mute voice audio' : 'Unmute voice audio'}
          title={isSoundEnabled ? 'Audio on' : 'Audio muted'}
          style={{
            width: '2rem',
            height: '2rem',
            borderRadius: '50%',
            background: isSoundEnabled ? 'var(--fmy-color-sky-50, #F0F9FF)' : 'var(--fmy-color-slate-100, #F1F5F9)',
            border: '1px solid',
            borderColor: isSoundEnabled ? 'var(--fmy-color-sky-300, #7DD3FC)' : 'var(--fmy-color-slate-200, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isSoundEnabled ? 'var(--fmy-color-sky-700, #0369A1)' : 'var(--fmy-color-slate-400, #94A3B8)',
            cursor: 'pointer',
          }}
        >
          {isSoundEnabled ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
              <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          )}
        </button>

        {/* Reset conversation */}
        <button
          type="button"
          onClick={onResetConversation}
          title={language === 'hi' ? 'नई बातचीत शुरू करें' : 'Restart conversation'}
          aria-label={language === 'hi' ? 'नई बातचीत शुरू करें' : 'Restart conversation'}
          style={{
            width: '2rem',
            height: '2rem',
            borderRadius: '50%',
            background: 'var(--fmy-color-slate-50, #F8FAFC)',
            border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--fmy-color-slate-600, #475569)',
            cursor: 'pointer',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        {/* Knowledge Admin Dashboard Navigation */}
        {onOpenAdminKnowledge && (
          <button
            type="button"
            onClick={onOpenAdminKnowledge}
            title={language === 'hi' ? 'ज्ञान प्रबंधन डैशबोर्ड' : 'Knowledge Management Dashboard'}
            aria-label="Open Knowledge Management Dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.35rem 0.65rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              background: '#0F172A',
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              marginLeft: '0.25rem',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>{language === 'hi' ? 'ज्ञान डैशबोर्ड' : 'Admin'}</span>
          </button>
        )}
      </div>
    </header>
  );
};
