import React from 'react';
import type { LanguageCode } from '../../services/voice/types';
import type { UserProfileState } from './ProfileEditorCard';

export interface ProfileConfirmationCardProps {
  profile: UserProfileState;
  language: LanguageCode;
  onConfirm: () => void;
  onEdit: () => void;
  isSaving?: boolean;
}

export const ProfileConfirmationCard: React.FC<ProfileConfirmationCardProps> = ({
  profile,
  language,
  onConfirm,
  onEdit,
  isSaving = false,
}) => {
  const isHi = language === 'hi' || language === 'hinglish';

  const occupationLabels: Record<string, { hi: string; en: string }> = {
    farmer: { hi: 'किसान / काश्तकार', en: 'Farmer / Cultivator' },
    student: { hi: 'विद्यार्थी (छात्र)', en: 'Student' },
    artisan_craftsperson: { hi: 'कारीगर / शिल्पकार', en: 'Artisan / Craftsperson' },
    street_vendor_micro_entrepreneur: { hi: 'दुकानदार / रेहड़ी-पटरी', en: 'Small Vendor / Shopkeeper' },
    agricultural_laborer: { hi: 'दैनिक मजदूर / श्रमिक', en: 'Daily Wage Laborer' },
    unemployed_jobseeker: { hi: 'बेरोजगार / नौकरी खोजकर्ता', en: 'Unemployed / Jobseeker' },
    retired_senior: { hi: 'वरिष्ठ नागरिक', en: 'Senior Citizen' },
  };

  const incomeLabels: Record<string, { hi: string; en: string }> = {
    below_1_lakh: { hi: '₹1 लाख से कम (BPL)', en: 'Below ₹1,00,000 (BPL)' },
    '1_to_2_5_lakh': { hi: '₹1 लाख से ₹2.5 लाख', en: '₹1,00,000 to ₹2,50,000' },
    '2_5_to_5_lakh': { hi: '₹2.5 लाख से ₹5 लाख', en: '₹2,50,000 to ₹5,00,000' },
    above_5_lakh: { hi: '₹5 लाख से अधिक', en: 'Above ₹5,00,000' },
  };

  const categoryLabels: Record<string, { hi: string; en: string }> = {
    general: { hi: 'सामान्य (General)', en: 'General' },
    obc: { hi: 'अन्य पिछड़ा वर्ग (OBC)', en: 'OBC (Other Backward Class)' },
    sc: { hi: 'अनुसूचित जाति (SC)', en: 'SC (Scheduled Caste)' },
    st: { hi: 'अनुसूचित जनजाति (ST)', en: 'ST (Scheduled Tribe)' },
  };

  const displayOccupation = occupationLabels[profile.occupation]?.[isHi ? 'hi' : 'en'] || profile.occupation || (isHi ? 'निर्दिष्ट नहीं' : 'Not specified');
  const displayIncome = incomeLabels[profile.incomeBracket]?.[isHi ? 'hi' : 'en'] || profile.incomeBracket || (isHi ? 'निर्दिष्ट नहीं' : 'Not specified');
  const displayCategory = categoryLabels[profile.category]?.[isHi ? 'hi' : 'en'] || profile.category || (isHi ? 'निर्दिष्ट नहीं' : 'Not specified');

  return (
    <div
      role="region"
      aria-label="प्रोफ़ाइल पुष्टि एवं सहमति"
      style={{
        width: '100%',
        maxWidth: '540px',
        background: '#FFFFFF',
        borderRadius: '1.25rem',
        border: '2px solid #10B981',
        boxShadow: '0 8px 24px rgba(16, 185, 129, 0.12)',
        padding: '1.25rem 1.5rem',
        boxSizing: 'border-box',
        animation: 'fmy-slide-in-up 0.3s ease-out',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
        <span style={{ fontSize: '1.3rem' }}>📋</span>
        <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
          {isHi ? 'विवरण की पुष्टि और सहमति' : 'Confirm Your Details & Consent'}
        </h2>
      </div>

      <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#475569', lineHeight: 1.4 }}>
        {isHi
          ? 'कृपया अपने द्वारा दिए गए विवरण की जांच करें। पुष्टि करने पर ही आपकी प्रोफ़ाइल सहेजी जाएगी और योजना पात्रता जांची जाएगी।'
          : 'Please review your details. Your profile will only be saved and checked for scheme eligibility after your explicit confirmation.'}
      </p>

      {/* Summary Grid */}
      <div
        style={{
          background: '#F8FAFC',
          borderRadius: '0.75rem',
          padding: '0.85rem',
          border: '1px solid #E2E8F0',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.65rem',
          marginBottom: '1rem',
          fontSize: '0.825rem',
        }}
      >
        <div>
          <span style={{ color: '#64748B', display: 'block', fontSize: '0.7rem' }}>
            {isHi ? 'राज्य (State)' : 'State'}
          </span>
          <strong style={{ color: '#0F172A' }}>{profile.state || (isHi ? 'निर्दिष्ट नहीं' : 'Not specified')}</strong>
        </div>

        <div>
          <span style={{ color: '#64748B', display: 'block', fontSize: '0.7rem' }}>
            {isHi ? 'व्यवसाय (Occupation)' : 'Occupation'}
          </span>
          <strong style={{ color: '#0F172A' }}>{displayOccupation}</strong>
        </div>

        <div>
          <span style={{ color: '#64748B', display: 'block', fontSize: '0.7rem' }}>
            {isHi ? 'आयु (Age)' : 'Age'}
          </span>
          <strong style={{ color: '#0F172A' }}>{profile.age ? `${profile.age} ${isHi ? 'वर्ष' : 'years'}` : (isHi ? 'निर्दिष्ट नहीं' : 'Not specified')}</strong>
        </div>

        <div>
          <span style={{ color: '#64748B', display: 'block', fontSize: '0.7rem' }}>
            {isHi ? 'वार्षिक आय (Annual Income)' : 'Annual Income'}
          </span>
          <strong style={{ color: '#0F172A' }}>{displayIncome}</strong>
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <span style={{ color: '#64748B', display: 'block', fontSize: '0.7rem' }}>
            {isHi ? 'सामाजिक वर्ग (Category)' : 'Social Category'}
          </span>
          <strong style={{ color: '#0F172A' }}>{displayCategory}</strong>
        </div>
      </div>

      {/* Trust & Privacy Notice */}
      <div
        style={{
          background: '#ECFDF5',
          border: '1px solid #A7F3D0',
          borderRadius: '0.5rem',
          padding: '0.65rem 0.85rem',
          fontSize: '0.75rem',
          color: '#065F46',
          marginBottom: '1.25rem',
          lineHeight: 1.35,
        }}
      >
        🔒 {isHi
          ? 'सहमति: यह जानकारी केवल सरकारी योजना पात्रता मिलान हेतु उपयोग होगी। कोई आधार या संवेदनशील दस्तावेज़ नहीं मांगा जाता।'
          : 'Consent: This information is used strictly to match eligibility for welfare benefits. No Aadhaar or sensitive documents are requested.'}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={onEdit}
          style={{
            flex: 1,
            padding: '0.75rem',
            borderRadius: '0.5rem',
            background: '#F1F5F9',
            border: '1px solid #CBD5E1',
            color: '#334155',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          {isHi ? '✏️ सुधार करें' : 'Edit Details'}
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={isSaving}
          style={{
            flex: 2,
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
            color: '#FFFFFF',
            border: 'none',
            fontWeight: 800,
            fontSize: '0.9rem',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
          }}
        >
          {isSaving
            ? (isHi ? 'सहेजा जा रहा है...' : 'Saving...')
            : (isHi ? '✓ सही है और सहेजें' : 'Confirm & Save')}
        </button>
      </div>
    </div>
  );
};
