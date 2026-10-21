import type { LanguageCode, SpeechSynthesisOptions } from './types';

class SpeechSynthesisService {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  private isUnlocked = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  public isAvailable(): boolean {
    return this.synth !== null;
  }

  private loadVoices(): void {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
    if (this.voices.length > 0) {
      this.voicesLoaded = true;
    }
  }

  public unlockAudio(): void {
    if (!this.synth || this.isUnlocked) return;
    // Play a silent or near-silent utterance to unlock audio context in browsers
    try {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0.01;
      this.synth.speak(silent);
      this.isUnlocked = true;
    } catch {
      // Ignored
    }
  }

  private getBestVoice(language: LanguageCode): SpeechSynthesisVoice | null {
    if (!this.voicesLoaded) {
      this.loadVoices();
    }
    const targetTag = language === 'hi' ? 'hi-IN' : 'en-IN';
    const fallbackTag = language === 'hi' ? 'hi' : 'en';

    // 1. Exact match (e.g. hi-IN or en-IN)
    let match = this.voices.find(v => v.lang.toLowerCase() === targetTag.toLowerCase());
    if (match) return match;

    // 2. Language prefix match (e.g. hi or en-US)
    match = this.voices.find(v => v.lang.toLowerCase().startsWith(fallbackTag));
    if (match) return match;

    // 3. Any default voice
    return this.voices.find(v => v.default) || (this.voices.length > 0 ? this.voices[0] : null);
  }

  public speak(text: string, options: SpeechSynthesisOptions): void {
    if (!this.synth) {
      options.onError?.(new Error('Speech synthesis not supported in this browser.'));
      return;
    }

    // Cancel any ongoing speech
    this.stop();

    const cleanText = text.trim();
    if (!cleanText) {
      options.onEnd?.();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voice = this.getBestVoice(options.language);
      if (voice) {
        utterance.voice = voice;
      }
      utterance.lang = options.language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = options.rate ?? (options.language === 'hi' ? 0.95 : 1.0);
      utterance.pitch = options.pitch ?? 1.0;

      utterance.onstart = () => {
        options.onStart?.();
      };

      utterance.onend = () => {
        options.onEnd?.();
      };

      utterance.onerror = (event) => {
        // 'interrupted' or 'canceled' are not fatal errors
        if (event.error === 'interrupted' || event.error === 'canceled') {
          options.onEnd?.();
        } else {
          options.onError?.(event);
        }
      };

      this.synth.speak(utterance);
    } catch (err) {
      options.onError?.(err);
    }
  }

  public stop(): void {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {
        // Ignored
      }
    }
  }

  public isSpeaking(): boolean {
    return this.synth ? this.synth.speaking : false;
  }
}

export const speechSynthesizer = new SpeechSynthesisService();
