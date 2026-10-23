import test from 'node:test';
import assert from 'node:assert/strict';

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

const EXPLICIT_ENGLISH_COMMANDS = [
  'switch to english', 'speak in english', 'talk in english', 'english please',
  'change to english', 'in english', 'अंग्रेजी में बात करो', 'अंग्रेजी'
];

const EXPLICIT_HINDI_COMMANDS = [
  'switch to hindi', 'speak in hindi', 'talk in hindi', 'hindi please',
  'change to hindi', 'in hindi', 'हिंदी में बात करो', 'हिंदी में बोलो', 'हिंदी'
];

const ISOLATED_COMMON_TOKENS = new Set([
  'hello', 'hi', 'hey', 'namaste', 'namaskar', 'pranam', 'yes', 'no', 'haan', 'nahi',
  'ok', 'okay', 'theek', 'sure', 'start', 'shuru', 'karo', 'please', 'thanks', 'thank you'
]);

function detectLanguage(text, currentLanguage = 'hi') {
  const clean = text.trim();
  if (!clean) return { detectedLanguage: currentLanguage, confidence: 0.5 };

  const lower = clean.toLowerCase();

  // 1. Explicit commands
  if (EXPLICIT_HINDI_COMMANDS.some(cmd => lower.includes(cmd))) {
    return { detectedLanguage: 'hi', confidence: 0.99 };
  }
  if (EXPLICIT_ENGLISH_COMMANDS.some(cmd => lower.includes(cmd))) {
    return { detectedLanguage: 'en', confidence: 0.99 };
  }

  // 2. Devanagari script
  let devanagariCount = 0;
  for (let i = 0; i < clean.length; i++) {
    if (DEVANAGARI_REGEX.test(clean[i])) devanagariCount++;
  }
  if (devanagariCount > 0) {
    const ratio = devanagariCount / clean.replace(/\s+/g, '').length;
    if (ratio > 0.2) return { detectedLanguage: 'hi', confidence: 0.95 };
  }

  // 3. Isolated common tokens: MUST NOT switch language
  const words = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length <= 2 && words.every(w => ISOLATED_COMMON_TOKENS.has(w))) {
    return { detectedLanguage: currentLanguage, confidence: 0.4 };
  }

  let hindiScore = 0;
  let englishScore = 0;

  for (const word of words) {
    if (HINDI_ROMAN_KEYWORDS.has(word)) hindiScore += 1.5;
    if (ENGLISH_KEYWORDS.has(word)) englishScore += 1.0;
  }

  if (hindiScore > 0 && englishScore > 0 && words.length >= 3) {
    return { detectedLanguage: 'hinglish', confidence: 0.85 };
  }

  if (hindiScore > englishScore) return { detectedLanguage: 'hi', confidence: 0.85 };
  if (englishScore >= 2 && words.length >= 3) return { detectedLanguage: 'en', confidence: 0.85 };
  return { detectedLanguage: currentLanguage, confidence: 0.5 };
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

test('Language Detection - Standard English Sustained Sentence', () => {
  const res = detectLanguage('I am looking for higher education scholarships and student grants');
  assert.equal(res.detectedLanguage, 'en');
  assert.ok(res.confidence >= 0.8);
});

test('Language Detection - "hello" alone does NOT switch language to English', () => {
  const res = detectLanguage('hello', 'hi');
  assert.equal(res.detectedLanguage, 'hi', 'Expected "hello" to remain Hindi, not flip to English');
  assert.ok(res.confidence < 0.5, 'Expected low confidence for isolated greeting token');
});

test('Language Detection - "hi" alone does NOT switch language to English', () => {
  const res = detectLanguage('hi', 'hi');
  assert.equal(res.detectedLanguage, 'hi', 'Expected "hi" to retain Hindi');
});

test('Language Detection - Explicit command switches to English', () => {
  const res = detectLanguage('please switch to english', 'hi');
  assert.equal(res.detectedLanguage, 'en');
  assert.ok(res.confidence > 0.9);
});

test('Language Detection - Empty Input Fallback Retains Current Language', () => {
  const res = detectLanguage('   ', 'hi');
  assert.equal(res.detectedLanguage, 'hi');
});
