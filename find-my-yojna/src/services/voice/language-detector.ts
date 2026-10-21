import type { LanguageDetectionResult } from './types';

// Devanagari character range: U+0900 to U+097F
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

/**
 * Detects whether an utterance is primarily Hindi or English,
 * handling both Devanagari script and Latin/Roman transliterated Hindi (Hinglish).
 */
export function detectLanguage(text: string): LanguageDetectionResult {
  const clean = text.trim();
  if (!clean) {
    return { detectedLanguage: 'en', confidence: 0.5, reason: 'empty_input' };
  }

  // 1. Direct Devanagari Script match
  let devanagariCount = 0;
  for (let i = 0; i < clean.length; i++) {
    if (DEVANAGARI_REGEX.test(clean[i])) {
      devanagariCount++;
    }
  }

  if (devanagariCount > 0) {
    const ratio = devanagariCount / clean.replace(/\s+/g, '').length;
    if (ratio > 0.2) {
      return {
        detectedLanguage: 'hi',
        confidence: Math.min(1.0, 0.7 + ratio * 0.3),
        reason: 'devanagari_script_detected',
      };
    }
  }

  // 2. Tokenize Roman words for Hinglish vs English detection
  const words = clean.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return { detectedLanguage: 'en', confidence: 0.5, reason: 'no_alphabetic_tokens' };
  }

  let hindiScore = 0;
  let englishScore = 0;

  for (const word of words) {
    if (HINDI_ROMAN_KEYWORDS.has(word)) {
      hindiScore += 1.5;
    }
    if (ENGLISH_KEYWORDS.has(word)) {
      englishScore += 1.0;
    }
  }

  if (hindiScore > englishScore) {
    const confidence = Math.min(0.95, 0.6 + (hindiScore / (words.length + 1)) * 0.4);
    return {
      detectedLanguage: 'hi',
      confidence,
      reason: 'hinglish_keywords_detected',
    };
  }

  if (englishScore > 0) {
    const confidence = Math.min(0.95, 0.6 + (englishScore / (words.length + 1)) * 0.4);
    return {
      detectedLanguage: 'en',
      confidence,
      reason: 'english_keywords_detected',
    };
  }

  // Default to English if ambiguous, but with low confidence
  return {
    detectedLanguage: 'en',
    confidence: 0.5,
    reason: 'ambiguous_default_en',
  };
}
