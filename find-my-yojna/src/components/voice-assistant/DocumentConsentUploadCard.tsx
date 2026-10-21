import React, { useState } from 'react';

export interface ExtractedField {
  key: string;
  labelEn: string;
  labelHi: string;
  extractedValue: string;
  isConfirmed: boolean;
}

export interface DocumentConsentUploadCardProps {
  language: 'hi' | 'en';
  onContinueWithoutDocs: () => void;
  onUploadSuccess: (docName: string, fields: ExtractedField[]) => void;
}

export const DocumentConsentUploadCard: React.FC<DocumentConsentUploadCardProps> = ({
  language,
  onContinueWithoutDocs,
  onUploadSuccess,
}) => {
  const [hasConsent, setHasConsent] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedDoc, setUploadedDoc] = useState<{ name: string; size: number } | null>(null);
  const [extractedFields, setExtractedFields] = useState<ExtractedField[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!hasConsent) {
      setFileError(
        language === 'hi'
          ? 'कृपया फ़ाइल अपलोड करने से पहले सहमति बॉक्स को चेक करें।'
          : 'Please check the consent box before uploading files.'
      );
      return;
    }

    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setFileError(
        language === 'hi'
          ? 'अमान्य फ़ाइल प्रकार। केवल PDF, JPG, या PNG समर्थित हैं।'
          : 'Invalid file type. Only PDF, JPG, and PNG are supported.'
      );
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setFileError(
        language === 'hi'
          ? 'फ़ाइल का आकार 10MB से अधिक नहीं होना चाहिए।'
          : 'File size must not exceed 10MB.'
      );
      return;
    }

    setIsUploading(true);
    setUploadedDoc({ name: file.name, size: file.size });

    // Mock OCR / attribute extraction for user preview & verification
    setTimeout(() => {
      const mockFields: ExtractedField[] = [
        {
          key: 'documentType',
          labelEn: 'Document Category',
          labelHi: 'दस्तावेज़ श्रेणी',
          extractedValue: file.name.toLowerCase().includes('khasra') || file.name.toLowerCase().includes('land')
            ? 'Land Record (Khatauni / RoR)'
            : 'Identity & Address Proof',
          isConfirmed: false,
        },
        {
          key: 'issuingAuthority',
          labelEn: 'Issuing Authority',
          labelHi: 'जारीकर्ता प्राधिकरण',
          extractedValue: 'State Revenue Department',
          isConfirmed: false,
        },
        {
          key: 'verifiedStatus',
          labelEn: 'Extraction Quality',
          labelHi: 'निकासी गुणवत्ता',
          extractedValue: 'Legible (Ready for review)',
          isConfirmed: true,
        },
      ];
      setExtractedFields(mockFields);
      setIsUploading(false);
    }, 1200);
  };

  const handleConfirmExtraction = () => {
    if (uploadedDoc) {
      onUploadSuccess(uploadedDoc.name, extractedFields);
    }
  };

  const handleDeleteDoc = () => {
    setUploadedDoc(null);
    setExtractedFields([]);
    setFileError(null);
  };

  return (
    <div
      className="helios-doc-card"
      style={{
        width: '100%',
        maxWidth: '540px',
        background: 'white',
        border: '1.5px solid var(--fmy-color-sky-300, #7DD3FC)',
        borderRadius: '1.25rem',
        padding: '1.25rem',
        boxShadow: '0 8px 24px rgba(14, 165, 233, 0.08)',
        animation: 'fmy-slide-in-up 0.3s cubic-bezier(0.2, 0, 0, 1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
        <div
          style={{
            width: '2.25rem',
            height: '2.25rem',
            borderRadius: '50%',
            background: 'var(--fmy-color-sky-100, #E0F2FE)',
            color: 'var(--fmy-color-sky-700, #0369A1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: 'var(--fmy-color-slate-900)' }}>
            {language === 'hi' ? 'दस्तावेज़ सत्यापन (वैकल्पिक)' : 'Supporting Documents (Optional)'}
          </h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--fmy-color-slate-500)' }}>
            {language === 'hi' ? 'सुरक्षित और सहमति आधारित' : 'Consent-based & private storage'}
          </span>
        </div>
      </div>

      <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--fmy-color-slate-600)', lineHeight: 1.45 }}>
        {language === 'hi'
          ? 'कुछ योजनाओं में अतिरिक्त सत्यापन दस्तावेज़ों की आवश्यकता हो सकती है। आप अभी दस्तावेज़ अपलोड कर सकते हैं, या बिना इसके सीधे योजनाएं देख सकते हैं।'
          : 'Some welfare schemes require supporting documents like land records or income certificates. You can upload them now or explore schemes without uploading.'}
      </p>

      {/* Consent Checkbox */}
      {!uploadedDoc && (
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.65rem',
            background: 'var(--fmy-color-sky-50, #F0F9FF)',
            border: '1px solid var(--fmy-color-sky-200)',
            borderRadius: '0.75rem',
            padding: '0.75rem',
            marginBottom: '1rem',
            cursor: 'pointer',
            fontSize: '0.825rem',
            color: 'var(--fmy-color-slate-700)',
            lineHeight: 1.4,
          }}
        >
          <input
            type="checkbox"
            checked={hasConsent}
            onChange={(e) => setHasConsent(e.target.checked)}
            style={{ marginTop: '0.2rem', accentColor: '#0284C7' }}
          />
          <span>
            {language === 'hi'
              ? 'मैं योजना पात्रता जांचने हेतु आवश्यक विवरण पढ़ने की सहमति देता/देती हूँ। मेरा डेटा किसी तीसरे पक्ष को नहीं बेचा जाएगा।'
              : 'I consent to extracting eligibility fields for scheme matching. Documents remain strictly in my private vault and are never shared.'}
          </span>
        </label>
      )}

      {/* File Upload Zone */}
      {!uploadedDoc && (
        <div style={{ marginBottom: '1.25rem' }}>
          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
              border: '2px dashed var(--fmy-color-slate-300, #CBD5E1)',
              borderRadius: '0.75rem',
              background: 'var(--fmy-color-slate-50, #F8FAFC)',
              cursor: hasConsent ? 'pointer' : 'not-allowed',
              opacity: hasConsent ? 1 : 0.65,
              transition: 'border-color 0.2s',
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: '#0284C7', marginBottom: '0.4rem' }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--fmy-color-slate-800)' }}>
              {language === 'hi' ? 'दस्तावेज़ चुनें (PDF, JPG, PNG)' : 'Select document (PDF, JPG, PNG)'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--fmy-color-slate-400)', marginTop: '2px' }}>
              {language === 'hi' ? 'अधिकतम आकार: 10MB' : 'Max size: 10MB'}
            </span>
            <input
              type="file"
              disabled={!hasConsent}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      )}

      {/* Error state */}
      {fileError && (
        <div style={{ color: '#B91C1C', fontSize: '0.8rem', marginBottom: '0.75rem', fontWeight: 500 }}>
          ⚠️ {fileError}
        </div>
      )}

      {/* Uploading progress */}
      {isUploading && (
        <div style={{ textAlign: 'center', padding: '1rem', color: 'var(--fmy-color-sky-700)', fontSize: '0.875rem', fontWeight: 600 }}>
          ⏳ {language === 'hi' ? 'दस्तावेज़ की जांच हो रही है...' : 'Extracting eligibility attributes safely...'}
        </div>
      )}

      {/* Uploaded & Extracted Preview */}
      {uploadedDoc && !isUploading && (
        <div style={{ background: 'var(--fmy-color-lavender-50)', border: '1px solid var(--fmy-color-lavender-200)', borderRadius: '0.75rem', padding: '0.85rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--fmy-color-lavender-900)' }}>
              📄 {uploadedDoc.name}
            </span>
            <button
              type="button"
              onClick={handleDeleteDoc}
              style={{ background: 'none', border: 'none', color: '#B91C1C', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}
            >
              {language === 'hi' ? 'हटाएं' : 'Delete'}
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--fmy-color-slate-600)', display: 'grid', gap: '0.35rem' }}>
            {extractedFields.map((field) => (
              <div key={field.key} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 500 }}>{language === 'hi' ? field.labelHi : field.labelEn}:</span>
                <span style={{ fontWeight: 600, color: 'var(--fmy-color-slate-900)' }}>{field.extractedValue}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handleConfirmExtraction}
              style={{
                flex: 1,
                padding: '0.45rem',
                borderRadius: '0.4rem',
                background: 'var(--fmy-color-lavender-700, #27653F)',
                color: 'white',
                border: 'none',
                fontWeight: 600,
                fontSize: '0.825rem',
                cursor: 'pointer',
              }}
            >
              {language === 'hi' ? 'निकाले गए विवरण की पुष्टि करें' : 'Confirm Attributes'}
            </button>
          </div>
        </div>
      )}

      {/* Bypass / Continue without documents */}
      <div style={{ display: 'flex', justifyContent: 'center', borderTop: '1px solid var(--fmy-color-slate-100)', paddingTop: '0.75rem' }}>
        <button
          type="button"
          onClick={onContinueWithoutDocs}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--fmy-color-slate-600)',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '0.4rem 0.8rem',
            borderRadius: '0.375rem',
          }}
        >
          {language === 'hi' ? 'बिना दस्तावेज़ आगे बढ़ें →' : 'Continue without documents →'}
        </button>
      </div>
    </div>
  );
};
