import test from 'node:test';
import assert from 'node:assert/strict';

// Import compiled or duplicate pure function for unit testing
const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const HINDI_ROMAN_KEYWORDS = new Set([
  'namaste', 'namaskar', 'pranam', 'kisan', 'yojna', 'yojana', 'sarkari',
  'paisa', 'paise', 'chahiye', 'chahiyea', 'madad', 'sahayata', 'aavedan',
  'patra', 'meri', 'mera', 'mere', 'hum', 'apna', 'kheti', 'zameen',
  'bima', 'rashan', 'ration', 'ghar', 'makan', 'shiksha', 'chhatravritti',
  'karz', 'rin', 'pension', 'ayushman', 'swasthya', 'mahila', 'beti',
  'vidhwa', 'vridha', 'divyang', 'viklang', 'rojgar', 'naukri', 'majdoor',
  'shramik', 'aadhar', 'pan', 'khasra', 'khatauni', 'daakhil', 'kaise',
  'kya', 'kab', 'kahan', 'kitna', 'milega', 'dena', 'karo', 'karein',
  'batao', 'bataiye', 'dhanyawad', 'theek', 'haan', 'nahi'
]);

const ENGLISH_KEYWORDS = new Set([
  'hello', 'hi', 'welcome', 'farmer', 'farming', 'scheme', 'schemes',
  'scholarship', 'scholarships', 'education', 'loan', 'subsidy', 'subsidies',
  'health', 'healthcare', 'hospital', 'insurance', 'housing', 'house',
  'pension', 'business', 'student', 'disability', 'apply', 'application',
  'status', 'track', 'documents', 'eligible', 'eligibility', 'income',
  'assistance', 'support', 'benefit', 'benefits', 'grant', 'funding',
  'yes', 'no', 'skip', 'cancel', 'submit', 'verify', 'help'
]);

function detectLanguage(text) {
  const clean = text.trim();
  if (!clean) return { detectedLanguage: 'en', confidence: 0.5 };

  let devanagariCount = 0;
  for (let i = 0; i < clean.length; i++) {
    if (DEVANAGARI_REGEX.test(clean[i])) devanagariCount++;
  }

  if (devanagariCount > 0) {
    const ratio = devanagariCount / clean.replace(/\s+/g, '').length;
    if (ratio > 0.2) return { detectedLanguage: 'hi', confidence: 0.9 };
  }

  const words = clean.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let hindiScore = 0;
  let englishScore = 0;

  for (const word of words) {
    if (HINDI_ROMAN_KEYWORDS.has(word)) hindiScore += 1.5;
    if (ENGLISH_KEYWORDS.has(word)) englishScore += 1.0;
  }

  if (hindiScore > englishScore) return { detectedLanguage: 'hi', confidence: 0.85 };
  if (englishScore > 0) return { detectedLanguage: 'en', confidence: 0.85 };
  return { detectedLanguage: 'en', confidence: 0.5 };
}

test('Language Detection - Pure Devanagari Hindi', () => {
  const res = detectLanguage('नमस्ते! मुझे किसान योजनाओं के बारे में जानना है');
  assert.equal(res.detectedLanguage, 'hi');
  assert.ok(res.confidence >= 0.8);
});

test('Language Detection - Hinglish (Latin script Hindi)', () => {
  const res = detectLanguage('mujhe kisan yojana ka aavedan karna hai');
  assert.equal(res.detectedLanguage, 'hi');
  assert.ok(res.confidence >= 0.8);
});

test('Language Detection - Standard English', () => {
  const res = detectLanguage('I am looking for higher education scholarships and student grants');
  assert.equal(res.detectedLanguage, 'en');
  assert.ok(res.confidence >= 0.8);
});

test('Language Detection - Empty Input Fallback', () => {
  const res = detectLanguage('   ');
  assert.equal(res.detectedLanguage, 'en');
});
