/**
 * Voice & Speech Integration Types
 */

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

export type LanguageCode = 'hi' | 'en' | 'hinglish';

export interface VoiceTranscriptResult {
  transcript: string;
  isFinal: boolean;
  confidence: number;
}

export interface VoiceError {
  code: 'not-allowed' | 'no-speech' | 'network' | 'aborted' | 'not-supported' | 'unknown';
  message: string;
  messageHi: string;
}

export interface LanguageDetectionResult {
  detectedLanguage: LanguageCode;
  confidence: number;
  reason: string;
}

export interface SpeechSynthesisOptions {
  language: LanguageCode;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: any) => void;
  onFallbackVoice?: (fallbackLang: string, voiceName: string) => void;
}
