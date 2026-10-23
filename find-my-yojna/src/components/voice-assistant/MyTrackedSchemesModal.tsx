import React, { useState, useEffect } from 'react';
import type { LanguageCode } from '../../services/voice/types';
import { apiClient } from '../../services/api-client';

export interface TrackedApplicationItem {
  id: string;
  userId: string;
  schemeId: string;
  schemeTitle: string;
  officialReferenceNumber?: string | null;
  currentStatus: string;
  statusLabel: string;
  statusDescription: string;
  lastStatusSyncAt: string;
  preparationStatus?: string | null;
  notificationConsent?: boolean | null;
  registrationConfirmedAt?: string | null;
  eligibilityAssessment?: {
    state?: string;
    overallStatus?: string;
    confidenceScore?: number;
    summaryReasons?: string[];
    caveats?: string[];
  } | null;
  assessedAt?: string | null;
  missingRequirements?: Array<{
    id?: string;
    requirementName?: string;
    description?: string;
  }> | null;
  timeline: Array<{
    stepId: string;
    stepNumber: number;
    title: string;
    description: string;
    status: string;
    startedAt?: string;
    completedAt?: string;
  }>;
  confirmationCheckpoints: Record<string, any>;
  officialTrackingUrl?: string | null;
  appliedAt?: string | null;
  withdrawnAt?: string | null;
  cancellationReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SchemeChangeNotification {
  id: string;
  title: string;
  message: string;
  relatedSchemeId?: string | null;
  createdAt?: string;
}

export interface MyTrackedSchemesModalProps {
  userId: string;
  language: LanguageCode;
  onClose: () => void;
  onSelectScheme?: (schemeId: string, schemeTitle: string) => void;
  onExplainNotice?: (schemeId: string, schemeTitle: string, notifs: SchemeChangeNotification[]) => void;
  onUntracked?: (appId: string) => void;
}

export const MyTrackedSchemesModal: React.FC<MyTrackedSchemesModalProps> = ({
  userId,
  language,
  onClose,
  onSelectScheme,
  onExplainNotice,
  onUntracked,
}) => {
  const [applications, setApplications] = useState<TrackedApplicationItem[]>([]);
  const [notifications, setNotifications] = useState<SchemeChangeNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTrackedSchemes = async () => {
    setIsLoading(true);
    try {
      const [appRes, notifRes] = await Promise.all([
        apiClient.get<TrackedApplicationItem[]>('/track/applications', { user_id: userId }),
        apiClient.get<SchemeChangeNotification[]>('/signals', { user_id: userId }),
      ]);

      if (appRes.success && appRes.data) {
        setApplications(appRes.data);
      }
      if (notifRes.success && notifRes.data) {
        setNotifications(notifRes.data);
      }
    } catch (err) {
      console.warn('Failed to load tracked schemes or notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrackedSchemes();
  }, [userId]);

  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  const handleWithdraw = async (appId: string) => {
    setActionInProgressId(appId);
    try {
      const res = await apiClient.post<any>(`/track/applications/${appId}/withdraw`, {
        cancellationReason: 'Citizen withdrew tracking via dashboard',
      });
      if (res.success && res.data) {
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? { ...a, ...res.data, currentStatus: 'withdrawn' } : a))
        );
        onUntracked?.(appId);
      }
    } catch (err) {
      console.error('Failed to withdraw tracking:', err);
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleReassess = async (appId: string) => {
    setActionInProgressId(appId);
    try {
      const res = await apiClient.post<any>(`/track/applications/${appId}/reassess`);
      if (res.success && res.data) {
        await fetchTrackedSchemes();
      }
    } catch (err) {
      console.error('Failed to reassess:', err);
    } finally {
      setActionInProgressId(null);
    }
  };

  const isHi = language === 'hi';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-schemes-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
      }}
    >
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '1.25rem',
          maxWidth: '580px',
          width: '100%',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
          border: '1px solid #E2E8F0',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.15rem 1.35rem',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{ fontSize: '1.4rem' }}>📋</span>
            <div>
              <h2
                id="my-schemes-title"
                style={{
                  margin: 0,
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: '#0F172A',
                }}
              >
                {isHi ? 'मेरी ट्रैक की गई योजनाएं' : 'My Tracked Schemes'}
              </h2>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                {isHi
                  ? 'इन-ऐप डेमो पंजीकरण एवं परिवर्तन सूचनाएं'
                  : 'In-app demo registration & revision change tracking'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isHi ? 'बंद करें' : 'Close'}
            style={{
              background: '#F1F5F9',
              border: 'none',
              borderRadius: '50%',
              width: '2rem',
              height: '2rem',
              cursor: 'pointer',
              color: '#64748B',
              fontSize: '1rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div
          style={{
            padding: '1.25rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {/* Honest Status Notice */}
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '0.75rem',
              background: '#F0FDF4',
              border: '1px solid #BBF7D0',
              fontSize: '0.8rem',
              color: '#166534',
              lineHeight: 1.45,
            }}
          >
            <strong>{isHi ? 'ईमानदार डेमो स्थिति:' : 'Honest Demo Status:'}</strong>{' '}
            {isHi
              ? 'यहाँ सहेजी गई योजनाएं आपके हेलिओस वर्कस्पेस में नियमों और दस्तावेज़ों के नए बदलावों को ट्रैक करती हैं। यह आधिकारिक सरकारी पोर्टल पर वास्तविक आवेदन नहीं है।'
              : 'Schemes tracked here monitor Knowledge Store revisions and eligibility criteria. This is an in-app workspace status, not an official statutory government submission.'}
          </div>

          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#64748B', fontSize: '0.9rem' }}>
              {isHi ? 'योजनाएं लोड हो रही हैं...' : 'Loading tracked schemes...'}
            </div>
          ) : applications.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2.5rem 1rem',
                color: '#64748B',
                background: '#F8FAFC',
                borderRadius: '0.85rem',
                border: '1px dashed #CBD5E1',
              }}
            >
              <span style={{ fontSize: '2rem', display: 'block', marginBottom: '0.5rem' }}>📭</span>
              <p style={{ margin: '0 0 0.5rem 0', fontWeight: 600, fontSize: '0.95rem', color: '#334155' }}>
                {isHi ? 'कोई ट्रैक की गई योजना नहीं मिली' : 'No tracked schemes yet'}
              </p>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B' }}>
                {isHi
                  ? 'सहायक से बात करते समय "इस योजना के लिए मुझे रजिस्टर करें" कहें।'
                  : 'Say "Register me for this scheme" while discovering schemes with the assistant.'}
              </p>
            </div>
          ) : (
            applications.map((app) => {
              const checkpoints = app.confirmationCheckpoints || {};
              const registeredVersion = checkpoints.publishedRevisionAtRegistration || 1;
              const schemeNotifs = notifications.filter(
                (n) => n.relatedSchemeId === app.schemeId
              );

              return (
                <div
                  key={app.id}
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '0.85rem',
                    padding: '1rem',
                    background: '#FFFFFF',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontFamily: 'monospace',
                          color: '#0284C7',
                          fontWeight: 700,
                          background: '#F0F9FF',
                          padding: '2px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        ID: {app.schemeId}
                      </span>
                      <h3
                        style={{
                          margin: '0.35rem 0 0 0',
                          fontSize: '1.05rem',
                          fontWeight: 700,
                          color: '#0F172A',
                        }}
                      >
                        {app.schemeTitle}
                      </h3>
                    </div>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        background: '#DCFCE7',
                        color: '#15803D',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ● {app.statusLabel || 'Demo Registered'}
                    </span>
                  </div>

                  {/* Metadata Row */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: '0.5rem',
                      padding: '0.6rem 0.75rem',
                      background: '#F8FAFC',
                      borderRadius: '0.5rem',
                      fontSize: '0.75rem',
                      color: '#475569',
                    }}
                  >
                    <div>
                      <span style={{ color: '#94A3B8', display: 'block' }}>
                        {isHi ? 'सहेजा गया:' : 'Date Added:'}
                      </span>
                      <strong>
                        {app.appliedAt || app.createdAt
                          ? new Date(app.appliedAt || app.createdAt).toLocaleDateString()
                          : 'Recent'}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: '#94A3B8', display: 'block' }}>
                        {isHi ? 'प्रकाशित संस्करण:' : 'Published Rev:'}
                      </span>
                      <strong>v{registeredVersion}</strong>
                    </div>
                    <div>
                      <span style={{ color: '#94A3B8', display: 'block' }}>
                        {isHi ? 'अंतिम जांच:' : 'Last Checked:'}
                      </span>
                      <strong>
                        {app.lastStatusSyncAt
                          ? new Date(app.lastStatusSyncAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Live'}
                      </strong>
                    </div>
                  </div>

                  {/* Change Notifications Section */}
                  {schemeNotifs.length > 0 && (
                    <div
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: '#FEF3C7',
                        border: '1.5px solid #FDE68A',
                        borderRadius: '0.65rem',
                        fontSize: '0.75rem',
                        color: '#92400E',
                      }}
                    >
                      <strong style={{ display: 'block', marginBottom: '0.2rem' }}>
                        ⚠️ {isHi ? 'योजना परिवर्तन सूचना:' : 'Scheme Change Notice:'}
                      </strong>
                      {schemeNotifs.map((n) => (
                        <div key={n.id} style={{ marginTop: '0.25rem' }}>
                          {n.message}
                        </div>
                      ))}
                      <div style={{ marginTop: '0.65rem' }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (onExplainNotice) {
                              onExplainNotice(app.schemeId, app.schemeTitle, schemeNotifs);
                            } else if (onSelectScheme) {
                              onSelectScheme(app.schemeId, app.schemeTitle);
                            }
                            onClose();
                          }}
                          style={{
                            padding: '0.45rem 0.85rem',
                            borderRadius: '0.4rem',
                            background: '#D97706',
                            color: '#FFFFFF',
                            border: 'none',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            boxShadow: '0 2px 6px rgba(217, 119, 6, 0.25)',
                          }}
                        >
                          <span>🔊</span>
                          <span>{isHi ? 'चैट में वॉइस संदेश के साथ समझाएं' : 'Explain in Chat with Voice'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Eligibility Assessment Details */}
                  {app.eligibilityAssessment && (
                    <div
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: app.eligibilityAssessment.state === 'ineligible' ? '#FEF2F2' : '#F0FDF4',
                        border: `1px solid ${app.eligibilityAssessment.state === 'ineligible' ? '#FECACA' : '#BBF7D0'}`,
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        color: app.eligibilityAssessment.state === 'ineligible' ? '#991B1B' : '#166534',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>
                          {isHi ? 'पात्रता मूल्यांकन:' : 'Eligibility Assessment:'}{' '}
                          {app.eligibilityAssessment.state?.toUpperCase()}
                        </strong>
                        <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                          {app.assessedAt ? new Date(app.assessedAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                      {app.eligibilityAssessment.caveats && app.eligibilityAssessment.caveats.length > 0 && (
                        <ul style={{ margin: '0.35rem 0 0 1rem', padding: 0, fontSize: '0.7rem', color: '#475569' }}>
                          {app.eligibilityAssessment.caveats.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Missing Requirements Checklist */}
                  {app.missingRequirements && app.missingRequirements.length > 0 && (
                    <div
                      style={{
                        padding: '0.6rem 0.75rem',
                        background: '#FFFBEB',
                        border: '1px solid #FDE68A',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        color: '#92400E',
                      }}
                    >
                      <strong>{isHi ? 'लंबित आवश्यकताएं:' : 'Pending Requirements:'}</strong>
                      <ul style={{ margin: '0.25rem 0 0 1rem', padding: 0 }}>
                        {app.missingRequirements.map((r, i) => (
                          <li key={i}>{r.requirementName || r.description}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                    {app.currentStatus !== 'withdrawn' && (
                      <button
                        type="button"
                        disabled={actionInProgressId === app.id}
                        onClick={() => handleReassess(app.id)}
                        style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '0.4rem',
                          background: '#F1F5F9',
                          color: '#0F172A',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: actionInProgressId === app.id ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {actionInProgressId === app.id ? (isHi ? 'पुनर्मूल्यांकन जारी...' : 'Reassessing...') : (isHi ? 'पुनर्मूल्यांकन करें' : 'Reassess')}
                      </button>
                    )}

                    {onSelectScheme && (
                      <button
                        type="button"
                        onClick={() => {
                          if (schemeNotifs.length > 0 && onExplainNotice) {
                            onExplainNotice(app.schemeId, app.schemeTitle, schemeNotifs);
                          } else {
                            onSelectScheme(app.schemeId, app.schemeTitle);
                          }
                          onClose();
                        }}
                        style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '0.4rem',
                          background: '#0284C7',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        {isHi ? 'विवरण पूछें' : 'Ask Details'}
                      </button>
                    )}

                    {app.currentStatus !== 'withdrawn' && (
                      <button
                        type="button"
                        disabled={actionInProgressId === app.id}
                        onClick={() => handleWithdraw(app.id)}
                        style={{
                          padding: '0.4rem 0.85rem',
                          borderRadius: '0.4rem',
                          background: '#FEE2E2',
                          color: '#DC2626',
                          border: '1px solid #FCA5A5',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: actionInProgressId === app.id ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {actionInProgressId === app.id ? (isHi ? 'हटाया जा रहा है...' : 'Withdrawing...') : (isHi ? 'ट्रैकिंग वापस लें' : 'Withdraw Tracking')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
