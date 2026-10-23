import type { LanguageCode, LanguageDetectionResult } from './types';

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

const EXPLICIT_ENGLISH_COMMANDS = [
  'switch to english', 'speak in english', 'talk in english', 'english please',
  'change to english', 'in english', 'अंग्रेजी में बात करो', 'अंग्रेजी'
];

const EXPLICIT_HINDI_COMMANDS = [
  'switch to hindi', 'speak in hindi', 'talk in hindi', 'hindi please',
  'change to hindi', 'in hindi', 'हिंदी में बात करो', 'हिंदी में बोलो', 'हिंदी'
];

const EXPLICIT_HINGLISH_COMMANDS = [
  'switch to hinglish', 'speak in hinglish', 'talk in hinglish', 'hinglish please',
  'हिंग्लिश'
];

// Single greeting / acknowledgement words that should NEVER trigger an automatic language flip
const ISOLATED_COMMON_TOKENS = new Set([
  'hello', 'hi', 'hey', 'namaste', 'namaskar', 'pranam', 'yes', 'no', 'haan', 'nahi',
  'ok', 'okay', 'theek', 'sure', 'start', 'shuru', 'karo', 'please', 'thanks', 'thank you'
]);

/**
 * Detects whether an utterance is primarily Hindi, English, or Hinglish,
 * handling both Devanagari script and Latin/Roman transliterated Hindi (Hinglish).
 * Prevents accidental flipping on isolated single-word utterances like "hello".
 */
export function detectLanguage(text: string, currentLanguage: LanguageCode = 'hi'): LanguageDetectionResult {
  const clean = text.trim();
  if (!clean) {
    return { detectedLanguage: currentLanguage, confidence: 0.5, reason: 'empty_input' };
  }

  const lower = clean.toLowerCase();

  // 1. Explicit language switch commands (high confidence)
  if (EXPLICIT_HINDI_COMMANDS.some(cmd => lower.includes(cmd))) {
    return { detectedLanguage: 'hi', confidence: 0.99, reason: 'explicit_hindi_command' };
  }
  if (EXPLICIT_ENGLISH_COMMANDS.some(cmd => lower.includes(cmd))) {
    return { detectedLanguage: 'en', confidence: 0.99, reason: 'explicit_english_command' };
  }
  if (EXPLICIT_HINGLISH_COMMANDS.some(cmd => lower.includes(cmd))) {
    return { detectedLanguage: 'hinglish', confidence: 0.99, reason: 'explicit_hinglish_command' };
  }

  // 2. Direct Devanagari Script match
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

  // 3. Tokenize Roman words
  const words = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return { detectedLanguage: currentLanguage, confidence: 0.5, reason: 'no_alphabetic_tokens' };
  }

  // CRITICAL REQUIREMENT: Do NOT switch language on isolated common words like "hello", "hi", "yes"
  if (words.length <= 2 && words.every(w => ISOLATED_COMMON_TOKENS.has(w))) {
    return {
      detectedLanguage: currentLanguage,
      confidence: 0.4,
      reason: 'isolated_greeting_or_token',
    };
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

  // If mixed Hindi/English vocabulary in Roman script -> Hinglish
  if (hindiScore > 0 && englishScore > 0 && words.length >= 3) {
    return {
      detectedLanguage: 'hinglish',
      confidence: 0.85,
      reason: 'mixed_hinglish_vocabulary',
    };
  }

  if (hindiScore > englishScore) {
    const confidence = Math.min(0.95, 0.6 + (hindiScore / (words.length + 1)) * 0.4);
    return {
      detectedLanguage: 'hi',
      confidence,
      reason: 'hinglish_keywords_detected',
    };
  }

  // Require sustained English preference (at least 3 words and clear English score) to switch
  if (englishScore >= 2 && words.length >= 3) {
    const confidence = Math.min(0.95, 0.6 + (englishScore / (words.length + 1)) * 0.4);
    return {
      detectedLanguage: 'en',
      confidence,
      reason: 'sustained_english_utterance',
    };
  }

  // Default to current language without flipping
  return {
    detectedLanguage: currentLanguage,
    confidence: 0.5,
    reason: 'retained_current_language',
  };
}
