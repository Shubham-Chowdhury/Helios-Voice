import React, { useState } from 'react';

export interface UserProfileState {
  state: string;
  age: string;
  occupation: string;
  incomeBracket: string;
  category: string;
  education: string;
}

export interface ProfileEditorCardProps {
  profile: UserProfileState;
  language: 'hi' | 'en';
  onSave: (updated: UserProfileState) => void;
  onClose: () => void;
}

export const ProfileEditorCard: React.FC<ProfileEditorCardProps> = ({
  profile,
  language,
  onSave,
  onClose,
}) => {
  const [formData, setFormData] = useState<UserProfileState>(profile);

  const handleChange = (field: keyof UserProfileState, val: string) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  return (
    <div
      className="helios-profile-card"
      style={{
        background: 'white',
        border: '1.5px solid var(--fmy-color-lavender-300, #A9D0AF)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 8px 24px rgba(23, 63, 43, 0.08)',
        animation: 'fmy-slide-in-up 0.25s ease-out',
        width: '100%',
        maxWidth: '540px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
            👤 {language === 'hi' ? 'आपकी प्रोफ़ाइल जानकारी' : 'Your Profile Information'}
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--fmy-color-slate-500)' }}>
            {language === 'hi' ? 'केवल पात्रता गणना हेतु उपयोग' : 'Used solely for scheme eligibility'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{ background: 'none', border: 'none', fontSize: '1rem', cursor: 'pointer', color: 'var(--fmy-color-slate-400)' }}
          aria-label={language === 'hi' ? 'बंद करें' : 'Close profile'}
        >
          ✕
        </button>
      </div>

      <div style={{ display: 'grid', gap: '0.85rem', marginBottom: '1.25rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--fmy-color-slate-700)', marginBottom: '3px' }}>
            {language === 'hi' ? 'राज्य (State)' : 'State'}
          </label>
          <input
            type="text"
            value={formData.state}
            onChange={(e) => handleChange('state', e.target.value)}
            placeholder="e.g. Uttar Pradesh, Maharashtra"
            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '0.4rem', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--fmy-color-slate-700)', marginBottom: '3px' }}>
              {language === 'hi' ? 'आयु (Age)' : 'Age'}
            </label>
            <input
              type="number"
              value={formData.age}
              onChange={(e) => handleChange('age', e.target.value)}
              placeholder="e.g. 35"
              style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '0.4rem', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--fmy-color-slate-700)', marginBottom: '3px' }}>
              {language === 'hi' ? 'सामाजिक वर्ग (Category)' : 'Social Category'}
            </label>
            <select
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
              style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '0.4rem', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            >
              <option value="">{language === 'hi' ? 'चुनें' : 'Select'}</option>
              <option value="general">General</option>
              <option value="obc">OBC</option>
              <option value="sc">SC</option>
              <option value="st">ST</option>
            </select>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--fmy-color-slate-700)', marginBottom: '3px' }}>
            {language === 'hi' ? 'व्यवसाय (Occupation)' : 'Occupation'}
          </label>
          <input
            type="text"
            value={formData.occupation}
            onChange={(e) => handleChange('occupation', e.target.value)}
            placeholder="e.g. Farmer, Student, Artisan, Shopkeeper"
            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '0.4rem', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--fmy-color-slate-700)', marginBottom: '3px' }}>
            {language === 'hi' ? 'वार्षिक आय (Annual Income)' : 'Annual Household Income'}
          </label>
          <select
            value={formData.incomeBracket}
            onChange={(e) => handleChange('incomeBracket', e.target.value)}
            style={{ width: '100%', padding: '0.45rem 0.65rem', borderRadius: '0.4rem', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
          >
            <option value="">{language === 'hi' ? 'चुनें' : 'Select'}</option>
            <option value="below_1_lakh">Below ₹1,00,000</option>
            <option value="1_to_2_5_lakh">₹1,00,000 to ₹2,50,000</option>
            <option value="2_5_to_5_lakh">₹2,50,000 to ₹5,00,000</option>
            <option value="above_5_lakh">Above ₹5,00,000</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={onClose}
          style={{ padding: '0.45rem 0.95rem', borderRadius: '0.4rem', background: '#F1F5F9', border: 'none', color: '#475569', fontWeight: 600, fontSize: '0.825rem', cursor: 'pointer' }}
        >
          {language === 'hi' ? 'रद्द करें' : 'Cancel'}
        </button>
        <button
          type="button"
          onClick={handleSave}
          style={{ padding: '0.45rem 1rem', borderRadius: '0.4rem', background: 'var(--fmy-color-lavender-700, #27653F)', border: 'none', color: 'white', fontWeight: 700, fontSize: '0.825rem', cursor: 'pointer' }}
        >
          {language === 'hi' ? 'सहेजें और योजनाएं अपडेट करें' : 'Save & Refresh Schemes'}
        </button>
      </div>
    </div>
  );
};
