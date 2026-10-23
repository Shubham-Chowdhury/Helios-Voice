import React, { useState } from 'react';
import type { LanguageCode } from '../../services/voice/types';

export interface ParsedChangeItem {
  icon: string;
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

export interface SchemeChangeDetails {
  id: string;
  schemeId: string;
  schemeTitle: string;
  category?: string;
  rawMessage: string;
  parsedChanges: ParsedChangeItem[];
  spokenExplanationEn: string;
  spokenExplanationHi: string;
  noticeDate?: string;
  officialPortalUrl?: string;
}

export interface VoiceSchemeChangeNoticeCardProps {
  notice: SchemeChangeDetails;
  isPlaying: boolean;
  isMuted: boolean;
  hasAudioError: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  onToggleMute: () => void;
  onReassess?: (schemeId: string) => void;
  onAcknowledge?: (noticeId: string) => void;
  language: LanguageCode;
}

export const VoiceSchemeChangeNoticeCard: React.FC<VoiceSchemeChangeNoticeCardProps> = ({
  notice,
  isPlaying,
  isMuted,
  hasAudioError,
  onPlay,
  onPause,
  onReplay,
  onToggleMute,
  onReassess,
  onAcknowledge,
  language,
}) => {
  const [showTranscript, setShowTranscript] = useState(false);
  const [isAcknowledged, setIsAcknowledged] = useState(false);

  const isHi = language === 'hi';
  const spokenText = isHi ? notice.spokenExplanationHi : notice.spokenExplanationEn;

  return (
    <div
      role="region"
      aria-label={isHi ? `योजना परिवर्तन सूचना: ${notice.schemeTitle}` : `Scheme Change Notice: ${notice.schemeTitle}`}
      style={{
        width: '100%',
        background: '#FFFDF7',
        borderRadius: '1rem',
        border: '1.5px solid #F59E0B',
        boxShadow: '0 4px 16px rgba(245, 158, 11, 0.12)',
        padding: '1.15rem',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top Banner Tag */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.72rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: '#B45309',
              background: '#FEF3C7',
              border: '1px solid #FDE68A',
              padding: '0.25rem 0.6rem',
              borderRadius: '9999px',
            }}
          >
            <span>⚠️</span>
            <span>{isHi ? 'योजना परिवर्तन सूचना' : 'Scheme Change Notice'}</span>
          </span>
          <span
            style={{
              fontSize: '0.68rem',
              fontFamily: 'monospace',
              color: '#0284C7',
              background: '#F0F9FF',
              padding: '2px 6px',
              borderRadius: '4px',
              fontWeight: 700,
            }}
          >
            ID: {notice.schemeId}
          </span>
        </div>

        {notice.noticeDate && (
          <span style={{ fontSize: '0.7rem', color: '#92400E', opacity: 0.85 }}>
            {notice.noticeDate}
          </span>
        )}
      </div>

      {/* Scheme Title Heading */}
      <div>
        <h3
          style={{
            margin: '0 0 0.25rem 0',
            fontSize: '1.15rem',
            fontWeight: 800,
            color: '#1E293B',
            lineHeight: 1.3,
          }}
        >
          {notice.schemeTitle}
        </h3>
        <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B' }}>
          {isHi
            ? 'आपकी ट्रैक की गई इस योजना में हाल ही में महत्वपूर्ण सरकारी संशोधन दर्ज किए गए हैं:'
            : 'Recent official modifications have been published for this scheme you are tracking:'}
        </p>
      </div>

      {/* Structured "What Has Changed" Section */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '0.75rem',
          border: '1px solid #FED7AA',
          padding: '0.85rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', borderBottom: '1px dashed #FDE68A', paddingBottom: '0.4rem' }}>
          <span style={{ fontSize: '0.9rem' }}>🔍</span>
          <strong style={{ fontSize: '0.825rem', color: '#92400E' }}>
            {isHi ? 'क्या-क्या बदला है (विवरण):' : 'What Has Changed:'}
          </strong>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {notice.parsedChanges.map((change, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.8rem' }}>
              <span style={{ fontSize: '1rem', lineHeight: 1 }}>{change.icon}</span>
              <div>
                <strong style={{ color: '#0F172A', display: 'block', fontSize: '0.825rem' }}>
                  {isHi ? change.titleHi : change.titleEn}
                </strong>
                <span style={{ color: '#475569', lineHeight: 1.35 }}>
                  {isHi ? change.detailHi : change.detailEn}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dedicated Voice Message Bar */}
      <div
        style={{
          background: isPlaying ? 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)' : '#F8FAFC',
          border: isPlaying ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
          borderRadius: '0.75rem',
          padding: '0.75rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          transition: 'all 0.25s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          {/* Animated voice pulse orb */}
          <div
            style={{
              width: '2rem',
              height: '2rem',
              borderRadius: '50%',
              background: isPlaying ? '#D97706' : '#94A3B8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              fontSize: '1rem',
              boxShadow: isPlaying ? '0 0 12px rgba(217, 119, 6, 0.45)' : 'none',
              transform: isPlaying ? 'scale(1.08)' : 'scale(1)',
              transition: 'all 0.2s ease',
            }}
          >
            {isPlaying ? '🔊' : '🔈'}
          </div>

          <div>
            <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0F172A' }}>
              {isHi ? 'वॉइस संदेश (बदलाव का स्पष्टीकरण)' : 'Voice Message (Explanation of Changes)'}
            </strong>
            <span style={{ fontSize: '0.72rem', color: isPlaying ? '#B45309' : '#64748B', fontWeight: isPlaying ? 700 : 500 }}>
              {isPlaying
                ? (isHi ? 'सहायक बोल रहा है...' : 'Assistant is speaking aloud...')
                : (isHi ? 'सुनने के लिए प्ले बटन दबाएं' : 'Click Play to hear spoken explanation')}
            </span>
          </div>
        </div>

        {/* Audio Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={isPlaying ? onPause : onPlay}
            aria-label={isPlaying ? 'Pause voice message' : 'Play voice message'}
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: '9999px',
              background: isPlaying ? '#B45309' : '#D97706',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 6px rgba(217, 119, 6, 0.25)',
            }}
          >
            <span>{isPlaying ? '⏸️' : '▶️'}</span>
            <span>{isPlaying ? (isHi ? 'रोकें' : 'Pause') : (isHi ? 'सुनें' : 'Listen')}</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            title={isHi ? 'पुनः सुनें' : 'Replay voice message'}
            aria-label="Replay voice message"
            style={{
              width: '2rem',
              height: '2rem',
              borderRadius: '50%',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            🔄
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? (isHi ? 'ध्वनि चालू करें' : 'Unmute') : (isHi ? 'म्यूट करें' : 'Mute')}
            aria-label="Toggle audio mute"
            style={{
              width: '2rem',
              height: '2rem',
              borderRadius: '50%',
              background: '#FFFFFF',
              border: '1px solid #CBD5E1',
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '0.85rem',
            }}
          >
            {isMuted ? '🔇' : '🔔'}
          </button>
        </div>
      </div>

      {hasAudioError && (
        <div style={{ fontSize: '0.72rem', color: '#DC2626', background: '#FEF2F2', padding: '0.35rem 0.6rem', borderRadius: '0.4rem' }}>
          {isHi ? 'ऑडियो प्लेबैक में समस्या आई। पुनः प्रयास करें।' : 'Audio playback error. Click retry.'}
        </div>
      )}

      {/* Spoken Text Transcript Toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        <button
          type="button"
          onClick={() => setShowTranscript((prev) => !prev)}
          style={{
            background: 'none',
            border: 'none',
            color: '#0284C7',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: 0,
            textAlign: 'left',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
          }}
        >
          <span>{showTranscript ? '▲' : '▼'}</span>
          <span>
            {showTranscript
              ? (isHi ? 'वॉइस संदेश का पाठ छुपाएं' : 'Hide spoken message transcript')
              : (isHi ? 'वॉइस संदेश का पूरा पाठ देखें' : 'View full spoken message transcript')}
          </span>
        </button>

        {showTranscript && (
          <div
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '0.5rem',
              padding: '0.65rem 0.85rem',
              fontSize: '0.78rem',
              color: '#334155',
              lineHeight: 1.45,
            }}
          >
            <em>"{spokenText}"</em>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', borderTop: '1px solid #FDE68A', paddingTop: '0.75rem' }}>
        {onReassess && (
          <button
            type="button"
            onClick={() => onReassess(notice.schemeId)}
            style={{
              padding: '0.45rem 0.95rem',
              borderRadius: '0.5rem',
              background: '#0284C7',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 2px 6px rgba(2, 132, 199, 0.25)',
            }}
          >
            <span>🔄</span>
            <span>{isHi ? 'पात्रता की पुनः जांच करें' : 'Reassess Eligibility'}</span>
          </button>
        )}

        <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
          {notice.officialPortalUrl && (
            <a
              href={notice.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: '0.5rem',
                background: '#F1F5F9',
                color: '#0F172A',
                border: '1px solid #CBD5E1',
                fontSize: '0.75rem',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <span>🏛️</span>
              <span>{isHi ? 'सरकारी पोर्टल' : 'Official Portal'}</span>
            </a>
          )}

          {onAcknowledge && !isAcknowledged && (
            <button
              type="button"
              onClick={() => {
                setIsAcknowledged(true);
                onAcknowledge(notice.id);
              }}
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: '0.5rem',
                background: '#ECFDF5',
                color: '#15803D',
                border: '1px solid #BBF7D0',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <span>✓</span>
              <span>{isHi ? 'समीक्षा की गई' : 'Acknowledge'}</span>
            </button>
          )}

          {isAcknowledged && (
            <span style={{ fontSize: '0.72rem', color: '#166534', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
              <span>✓</span> {isHi ? 'स्वीकृत' : 'Acknowledged'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
