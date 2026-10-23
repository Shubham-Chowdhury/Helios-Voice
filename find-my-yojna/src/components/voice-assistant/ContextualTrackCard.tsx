import React from 'react';

export interface RecordedApplication {
  id: string;
  schemeTitle: string;
  schemeTitleHi?: string;
  applicationNumber: string;
  status:
    | 'draft'
    | 'submitted'
    | 'submitted_externally'
    | 'under_verification'
    | 'approved'
    | 'action_required'
    | 'tracked'
    | 'collecting_information'
    | 'ready_for_review'
    | 'withdrawn';
  submissionDate: string;
  lastUpdated: string;
  notes?: string;
  officialPortalUrl?: string;
}

export interface ContextualTrackCardProps {
  application: RecordedApplication;
  language: 'hi' | 'en';
  onClose: () => void;
}

export const ContextualTrackCard: React.FC<ContextualTrackCardProps> = ({
  application,
  language,
  onClose,
}) => {
  const getStatusBadge = (status: RecordedApplication['status']) => {
    switch (status) {
      case 'approved':
        return {
          label: language === 'hi' ? 'स्वीकृत' : 'Approved',
          bg: '#ECFDF5',
          text: '#047857',
        };
      case 'submitted':
      case 'submitted_externally':
        return {
          label: language === 'hi' ? 'बाहरी पोर्टल पर दर्ज' : 'Submitted Externally',
          bg: '#F0F9FF',
          text: '#0284C7',
        };
      case 'tracked':
        return {
          label: language === 'hi' ? 'डैशबोर्ड में ट्रैक' : 'Tracked In-App',
          bg: '#F0FDF4',
          text: '#15803D',
        };
      case 'collecting_information':
        return {
          label: language === 'hi' ? 'जानकारी एकत्र की जा रही है' : 'Collecting Information',
          bg: '#FEF3C7',
          text: '#92400E',
        };
      case 'ready_for_review':
        return {
          label: language === 'hi' ? 'समीक्षा के लिए तैयार' : 'Ready for Review',
          bg: '#EDE9FE',
          text: '#6D28D9',
        };
      case 'withdrawn':
        return {
          label: language === 'hi' ? 'ट्रैकिंग रद्द' : 'Withdrawn',
          bg: '#F3F4F6',
          text: '#4B5563',
        };
      case 'under_verification':
        return {
          label: language === 'hi' ? 'सत्यापन जारी' : 'Under Verification',
          bg: '#FFFBEB',
          text: '#B45309',
        };
      default:
        return {
          label: language === 'hi' ? 'कार्रवाई आवश्यक' : 'Action Required',
          bg: '#FEF2F2',
          text: '#B91C1C',
        };
    }
  };

  const badge = getStatusBadge(application.status);

  return (
    <div
      className="helios-track-card"
      style={{
        background: 'white',
        border: '1px solid var(--fmy-color-slate-200, #E2E8F0)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        animation: 'fmy-slide-in-up 0.25s ease-out',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
        <div>
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--fmy-color-slate-500)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {language === 'hi' ? 'नागरिक द्वारा दर्ज आवेदन स्थिति' : 'User-Recorded Application Status'}
          </span>
          <h3 style={{ margin: '0.2rem 0 0 0', fontSize: '1.15rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
            {language === 'hi' && application.schemeTitleHi ? application.schemeTitleHi : application.schemeTitle}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{ background: 'none', border: 'none', fontSize: '1rem', cursor: 'pointer', color: 'var(--fmy-color-slate-400)' }}
          aria-label={language === 'hi' ? 'बंद करें' : 'Close tracking'}
        >
          ✕
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          margin: '0.5rem 0 0.85rem 0',
        }}
      >
        <span
          style={{
            fontSize: '0.8rem',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '9999px',
            background: badge.bg,
            color: badge.text,
          }}
        >
          ● {badge.label}
        </span>
        <span style={{ fontSize: '0.8rem', color: 'var(--fmy-color-slate-600)' }}>
          {language === 'hi' ? 'आवेदन सं: ' : 'Ref #: '}
          <strong>{application.applicationNumber}</strong>
        </span>
      </div>

      <div style={{ fontSize: '0.8rem', color: 'var(--fmy-color-slate-600)', display: 'grid', gap: '0.35rem', background: 'var(--fmy-color-slate-50)', padding: '0.75rem', borderRadius: '0.5rem' }}>
        <div>
          <span>{language === 'hi' ? 'आवेदन की तारीख: ' : 'Submission Date: '}</span>
          <strong>{application.submissionDate}</strong>
        </div>
        <div>
          <span>{language === 'hi' ? 'अंतिम अपडेट: ' : 'Last Updated: '}</span>
          <strong>{application.lastUpdated}</strong>
        </div>
        {application.notes && (
          <div>
            <span>{language === 'hi' ? 'टिप्पणी: ' : 'Notes: '}</span>
            <span>{application.notes}</span>
          </div>
        )}
      </div>

      {application.officialPortalUrl && (
        <div style={{ marginTop: '0.85rem', display: 'flex', justifyContent: 'flex-end' }}>
          <a
            href={application.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--fmy-color-sky-700)',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
            }}
          >
            {language === 'hi' ? 'आधिकारिक पोर्टल पर वास्तविक स्थिति देखें' : 'View on official government portal'} ↗
          </a>
        </div>
      )}
    </div>
  );
};
