import type { LanguageCode, VoiceError, VoiceTranscriptResult } from './types';

// Browser global SpeechRecognition typings
interface IWindowWithSpeech extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export class SpeechRecognitionService {
  private recognition: any = null;
  private isListening = false;
  private language: LanguageCode = 'hi';

  constructor() {
    if (typeof window !== 'undefined') {
      const win = window as unknown as IWindowWithSpeech;
      const SpeechRecognitionImpl = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRecognitionImpl) {
        this.recognition = new SpeechRecognitionImpl();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;
      }
    }
  }

  public isAvailable(): boolean {
    return this.recognition !== null;
  }

  public getIsListening(): boolean {
    return this.isListening;
  }

  public getLanguage(): LanguageCode {
    return this.language;
  }

  public startListening(
    language: LanguageCode,
    callbacks: {
      onResult: (result: VoiceTranscriptResult) => void;
      onError: (error: VoiceError) => void;
      onEnd: () => void;
    }
  ): void {
    if (!this.recognition) {
      callbacks.onError({
        code: 'not-supported',
        message: 'Speech recognition is not supported in this browser. Please use keyboard input.',
        messageHi: 'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। कृपया लिखकर जारी रखें।',
      });
      return;
    }

    if (this.isListening) {
      try {
        this.recognition.abort();
      } catch {
        // Ignored
      }
    }

    this.language = language;
    // Set speech language to Indian variant (hi-IN handles Hindi and Hinglish loanwords)
    this.recognition.lang = language === 'en' ? 'en-IN' : 'hi-IN';

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      let confidence = 0.85;

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const item = event.results[i];
        if (item.isFinal) {
          finalTranscript += item[0].transcript;
          if (item[0].confidence) confidence = item[0].confidence;
        } else {
          interimTranscript += item[0].transcript;
        }
      }

      const text = (finalTranscript || interimTranscript).trim();
      if (text) {
        callbacks.onResult({
          transcript: text,
          isFinal: Boolean(finalTranscript),
          confidence,
        });
      }
    };

    this.recognition.onerror = (event: any) => {
      this.isListening = false;
      const errCode = event.error;

      let voiceErr: VoiceError;
      switch (errCode) {
        case 'not-allowed':
          voiceErr = {
            code: 'not-allowed',
            message: 'Microphone permission was denied. Please allow microphone access in browser settings.',
            messageHi: 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग में अनुमति दें।',
          };
          break;
        case 'no-speech':
          voiceErr = {
            code: 'no-speech',
            message: 'No speech was detected. Please try speaking again.',
            messageHi: 'कोई आवाज़ सुनाई नहीं दी। कृपया पुनः बोलें।',
          };
          break;
        case 'network':
          voiceErr = {
            code: 'network',
            message: 'Network issue occurred during speech recognition. You can type your request.',
            messageHi: 'नेटवर्क में समस्या आई। आप लिखकर भी भेज सकते हैं।',
          };
          break;
        case 'aborted':
          voiceErr = {
            code: 'aborted',
            message: 'Voice listening was stopped.',
            messageHi: 'आवाज़ सुनना रोक दिया गया।',
          };
          break;
        default:
          voiceErr = {
            code: 'unknown',
            message: event.message || `Speech recognition error (${errCode})`,
            messageHi: 'आवाज़ पहचान में त्रुटि हुई। कृपया दोबारा प्रयास करें।',
          };
      }
      callbacks.onError(voiceErr);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      callbacks.onEnd();
    };

    try {
      this.recognition.start();
    } catch (err: any) {
      this.isListening = false;
      callbacks.onError({
        code: 'unknown',
        message: err?.message || 'Could not start microphone.',
        messageHi: 'माइक्रोफ़ोन शुरू नहीं हो सका।',
      });
    }
  }

  public stopListening(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // Ignored
      }
      this.isListening = false;
    }
  }

  public abort(): void {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.abort();
      } catch {
        // Ignored
      }
      this.isListening = false;
    }
  }
}

export const speechRecognizer = new SpeechRecognitionService();
