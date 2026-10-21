import { useState, useEffect, useCallback, useRef } from 'react';
import type { LanguageCode, VoiceError, VoiceState } from '../services/voice/types';
import { speechRecognizer } from '../services/voice/speech-recognition';
import { speechSynthesizer } from '../services/voice/speech-synthesis';
import { detectLanguage } from '../services/voice/language-detector';

export interface UseVoiceAssistantOptions {
  initialLanguage?: LanguageCode;
  onFinalTranscript?: (transcript: string, detectedLang: LanguageCode) => void;
  autoSpeakResponses?: boolean;
}

export function useVoiceAssistant(options: UseVoiceAssistantOptions = {}) {
  const [language, setLanguage] = useState<LanguageCode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('helios_preferred_lang');
      if (saved === 'hi' || saved === 'en') return saved;
    }
    return options.initialLanguage || 'hi';
  });

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<VoiceError | null>(null);
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('helios_sound_enabled');
      return saved !== 'false';
    }
    return true;
  });

  const isMicAvailable = speechRecognizer.isAvailable();
  const isTtsAvailable = speechSynthesizer.isAvailable();

  // Ref to hold options callback to avoid stale closures
  const onFinalTranscriptRef = useRef(options.onFinalTranscript);
  onFinalTranscriptRef.current = options.onFinalTranscript;

  const updateLanguage = useCallback((newLang: LanguageCode) => {
    setLanguage(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('helios_preferred_lang', newLang);
    }
  }, []);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('helios_sound_enabled', String(next));
      }
      if (!next) {
        speechSynthesizer.stop();
        if (voiceState === 'speaking') {
          setVoiceState('idle');
        }
      }
      return next;
    });
  }, [voiceState]);

  const unlockAudio = useCallback(() => {
    speechSynthesizer.unlockAudio();
  }, []);

  const stopSpeaking = useCallback(() => {
    speechSynthesizer.stop();
    setVoiceState((current) => (current === 'speaking' ? 'idle' : current));
  }, []);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      if (!isSoundEnabled || !isTtsAvailable || !text.trim()) {
        onEnd?.();
        return;
      }

      setVoiceState('speaking');
      speechSynthesizer.speak(text, {
        language,
        onStart: () => {
          setVoiceState('speaking');
        },
        onEnd: () => {
          setVoiceState('idle');
          onEnd?.();
        },
        onError: () => {
          setVoiceState('idle');
          onEnd?.();
        },
      });
    },
    [isSoundEnabled, isTtsAvailable, language]
  );

  const startListening = useCallback(() => {
    // If speaking, interrupt speech first
    speechSynthesizer.stop();
    setError(null);
    setTranscript('');
    setInterimTranscript('');
    setVoiceState('listening');

    speechRecognizer.startListening(language, {
      onResult: (res) => {
        if (res.isFinal) {
          setTranscript(res.transcript);
          setInterimTranscript('');
          setVoiceState('processing');

          // Language detection from user utterance
          const detection = detectLanguage(res.transcript);
          if (detection.confidence > 0.7 && detection.detectedLanguage !== language) {
            updateLanguage(detection.detectedLanguage);
          }

          if (onFinalTranscriptRef.current) {
            onFinalTranscriptRef.current(res.transcript, detection.detectedLanguage);
          }
        } else {
          setInterimTranscript(res.transcript);
        }
      },
      onError: (err) => {
        setError(err);
        setVoiceState('error');
        // Auto reset after 3 seconds for transient errors like no-speech
        if (err.code === 'no-speech' || err.code === 'aborted') {
          setTimeout(() => {
            setVoiceState('idle');
          }, 3000);
        }
      },
      onEnd: () => {
        setVoiceState((curr) => (curr === 'listening' ? 'idle' : curr));
      },
    });
  }, [language, updateLanguage]);

  const stopListening = useCallback(() => {
    speechRecognizer.stopListening();
    setVoiceState((curr) => (curr === 'listening' ? 'idle' : curr));
  }, []);

  const toggleListening = useCallback(() => {
    if (voiceState === 'speaking') {
      stopSpeaking();
      return;
    }
    if (voiceState === 'listening') {
      stopListening();
    } else {
      startListening();
    }
  }, [voiceState, stopSpeaking, stopListening, startListening]);

  const correctTranscript = useCallback((newText: string) => {
    setTranscript(newText);
    const detection = detectLanguage(newText);
    if (detection.confidence > 0.7 && detection.detectedLanguage !== language) {
      updateLanguage(detection.detectedLanguage);
    }
  }, [language, updateLanguage]);

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      speechRecognizer.abort();
      speechSynthesizer.stop();
    };
  }, []);

  return {
    voiceState,
    setVoiceState,
    transcript: transcript || interimTranscript,
    isInterim: !transcript && Boolean(interimTranscript),
    error,
    language,
    setLanguage: updateLanguage,
    isMicAvailable,
    isTtsAvailable,
    isSoundEnabled,
    toggleSound,
    unlockAudio,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    correctTranscript,
    clearTranscript,
  };
}
