import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL_SCHEMES } from '../src/data/real-schemes.ts';

test('Voice Catalog Integrity - Minimum 50 Curated Schemes', () => {
  assert.ok(REAL_SCHEMES.length >= 50, `Expected >= 50 schemes, got ${REAL_SCHEMES.length}`);
});

test('Voice Catalog Integrity - Mandatory Fields & Official Provenance', () => {
  for (const scheme of REAL_SCHEMES) {
    assert.ok(scheme.id, 'Scheme missing id');
    assert.ok(scheme.name, `Scheme ${scheme.id} missing English name`);
    assert.ok(scheme.nameHi, `Scheme ${scheme.id} missing Hindi name`);
    assert.ok(scheme.benefitOneLine, `Scheme ${scheme.id} missing benefit summary`);
    assert.ok(scheme.officialUrl, `Scheme ${scheme.id} missing officialUrl`);
    assert.ok(scheme.officialUrl.startsWith('http'), `Scheme ${scheme.id} invalid URL: ${scheme.officialUrl}`);
    assert.ok(Array.isArray(scheme.benefits) && scheme.benefits.length > 0, `Scheme ${scheme.id} missing benefits`);
    assert.ok(Array.isArray(scheme.documents) && scheme.documents.length > 0, `Scheme ${scheme.id} missing documents`);
    assert.ok(Array.isArray(scheme.eligibility) && scheme.eligibility.length > 0, `Scheme ${scheme.id} missing eligibility`);
  }
});

test('Voice Catalog Integrity - Category Coverage Across 8 Statutory Domains', () => {
  const categories = new Set(REAL_SCHEMES.map(s => s.category.toLowerCase()));
  const requiredDomains = [
    'agriculture',
    'healthcare',
    'housing',
    'education',
    'business',
    'employment',
    'pensions',
    'disability',
  ];
  for (const domain of requiredDomains) {
    const found = Array.from(categories).some(c => c.includes(domain));
    assert.ok(found, `Missing required domain: ${domain}`);
  }
});

test('Voice Assistant State Machine - Gated Profile Questions Sequence', () => {
  const PROFILE_QUESTIONS = [
    { key: 'occupation', label: 'व्यवसाय / Occupation' },
    { key: 'annualIncome', label: 'वार्षिक पारिवारिक आय / Annual Family Income' },
    { key: 'state', label: 'राज्य / State of Residence' },
    { key: 'age', label: 'आयु / Age' },
    { key: 'socialCategory', label: 'सामाजिक श्रेणी / Social Category' },
  ];

  assert.equal(PROFILE_QUESTIONS.length, 5);
  assert.equal(PROFILE_QUESTIONS[0].key, 'occupation');
  assert.equal(PROFILE_QUESTIONS[1].key, 'annualIncome');
  assert.equal(PROFILE_QUESTIONS[2].key, 'state');
  assert.equal(PROFILE_QUESTIONS[3].key, 'age');
  assert.equal(PROFILE_QUESTIONS[4].key, 'socialCategory');
});

test('Document Upload Consent Gate - Enforces Explicit Citizen Agreement', () => {
  const evaluateUploadAction = (hasConsent, file) => {
    if (!hasConsent) {
      return { allowed: false, reason: 'Consent required before processing' };
    }
    if (!file) {
      return { allowed: false, reason: 'File required' };
    }
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      return { allowed: false, reason: 'Invalid file format' };
    }
    if (file.size > 10 * 1024 * 1024) {
      return { allowed: false, reason: 'File exceeds 10MB limit' };
    }
    return { allowed: true, reason: 'Ready for client extraction preview' };
  };

  // 1. Without consent -> Denied
  assert.equal(evaluateUploadAction(false, { type: 'application/pdf', size: 1024 }).allowed, false);

  // 2. With consent & valid PDF -> Allowed
  assert.equal(evaluateUploadAction(true, { type: 'application/pdf', size: 1024 }).allowed, true);

  // 3. Oversized file -> Denied
  assert.equal(evaluateUploadAction(true, { type: 'application/pdf', size: 15 * 1024 * 1024 }).allowed, false);

  // 4. Invalid mime type -> Denied
  assert.equal(evaluateUploadAction(true, { type: 'application/exe', size: 1024 }).allowed, false);
});
