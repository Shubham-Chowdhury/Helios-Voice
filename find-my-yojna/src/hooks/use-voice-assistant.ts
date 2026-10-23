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
      if (saved === 'hi' || saved === 'en' || saved === 'hinglish') return saved;
    }
    return options.initialLanguage || 'hi';
  });

  const [fallbackVoiceNotice, setFallbackVoiceNotice] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<VoiceError | null>(null);

  // Continuous voice loop state
  const [isContinuousVoice, setIsContinuousVoice] = useState<boolean>(false);
  const isContinuousVoiceRef = useRef<boolean>(false);
  isContinuousVoiceRef.current = isContinuousVoice;

  const isExplicitlyStoppedRef = useRef<boolean>(true);
  const consecutiveErrorsRef = useRef<number>(0);
  const restartTimerRef = useRef<any>(null);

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

  const startListening = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }

    // Interrupt any ongoing speech synthesis before capturing
    speechSynthesizer.stop();
    setError(null);
    setTranscript('');
    setInterimTranscript('');
    setVoiceState('listening');

    speechRecognizer.startListening(language, {
      onResult: (res) => {
        if (res.isFinal) {
          // Immediately stop recognition so microphone cannot capture assistant's speech or processing noise
          speechRecognizer.stopListening();
          setTranscript(res.transcript);
          setInterimTranscript('');
          setVoiceState('processing');
          consecutiveErrorsRef.current = 0;

          // Language detection from user utterance with current language context
          const detection = detectLanguage(res.transcript, language);
          if (detection.confidence >= 0.85 && detection.detectedLanguage !== language) {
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

        // Fatal errors: Stop continuous voice immediately to prevent endless loops
        if (err.code === 'not-allowed' || err.code === 'not-supported') {
          isExplicitlyStoppedRef.current = true;
          setIsContinuousVoice(false);
          isContinuousVoiceRef.current = false;
          return;
        }

        // Transient silence / no-speech: retry if continuous mode is still active
        if (err.code === 'no-speech') {
          if (isContinuousVoiceRef.current && !isExplicitlyStoppedRef.current) {
            consecutiveErrorsRef.current += 1;
            if (consecutiveErrorsRef.current <= 5) {
              restartTimerRef.current = setTimeout(() => {
                if (
                  isContinuousVoiceRef.current &&
                  !isExplicitlyStoppedRef.current &&
                  !speechSynthesizer.isSpeaking()
                ) {
                  startListening();
                }
              }, 500);
              return;
            }
          }
        }

        if (err.code === 'aborted') {
          return;
        }

        setTimeout(() => {
          setVoiceState((curr) => (curr === 'error' ? 'idle' : curr));
        }, 2000);
      },
      onEnd: () => {
        setVoiceState((curr) => {
          if (curr === 'listening') {
            // If ended naturally and continuous mode is active, resume
            if (
              isContinuousVoiceRef.current &&
              !isExplicitlyStoppedRef.current &&
              !speechSynthesizer.isSpeaking()
            ) {
              restartTimerRef.current = setTimeout(() => {
                if (
                  isContinuousVoiceRef.current &&
                  !isExplicitlyStoppedRef.current &&
                  !speechSynthesizer.isSpeaking()
                ) {
                  startListening();
                }
              }, 400);
            }
            return 'idle';
          }
          return curr;
        });
      },
    });
  }, [language, updateLanguage]);

  const stopListening = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    speechRecognizer.stopListening();
    setVoiceState((curr) => (curr === 'listening' ? 'idle' : curr));
  }, []);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      // Always stop microphone before speaking begins to avoid acoustic feedback
      stopListening();

      if (!isSoundEnabled || !isTtsAvailable || !text.trim()) {
        setVoiceState('idle');
        onEnd?.();
        // If continuous voice is active, resume listening after brief safety gap
        if (isContinuousVoiceRef.current && !isExplicitlyStoppedRef.current) {
          restartTimerRef.current = setTimeout(() => {
            if (isContinuousVoiceRef.current && !isExplicitlyStoppedRef.current) {
              startListening();
            }
          }, 350);
        }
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
          // Natural continuous loop: SPEAKING -> LISTENING
          if (isContinuousVoiceRef.current && !isExplicitlyStoppedRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (
                isContinuousVoiceRef.current &&
                !isExplicitlyStoppedRef.current &&
                !speechSynthesizer.isSpeaking()
              ) {
                startListening();
              }
            }, 450); // 450ms safety buffer allows room echo and speaker discharge to clear
          }
        },
        onError: () => {
          setVoiceState('idle');
          onEnd?.();
          if (isContinuousVoiceRef.current && !isExplicitlyStoppedRef.current) {
            restartTimerRef.current = setTimeout(() => {
              if (
                isContinuousVoiceRef.current &&
                !isExplicitlyStoppedRef.current &&
                !speechSynthesizer.isSpeaking()
              ) {
                startListening();
              }
            }, 600);
          }
        },
        onFallbackVoice: (fallbackLang, voiceName) => {
          setFallbackVoiceNotice(
            `सूचना: हिंदी आवाज़ उपलब्ध नहीं है। डिफ़ॉल्ट आवाज़ (${voiceName} - ${fallbackLang}) में बोला जा रहा है।`
          );
        },
      });
    },
    [isSoundEnabled, isTtsAvailable, language, startListening, stopListening]
  );

  const startContinuousVoice = useCallback(() => {
    isExplicitlyStoppedRef.current = false;
    consecutiveErrorsRef.current = 0;
    setIsContinuousVoice(true);
    unlockAudio();
    startListening();
  }, [unlockAudio, startListening]);

  const pauseContinuousVoice = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    speechRecognizer.stopListening();
    speechSynthesizer.stop();
    setIsContinuousVoice(false);
    isContinuousVoiceRef.current = false;
    setVoiceState('idle');
  }, []);

  const stopContinuousVoice = useCallback(() => {
    isExplicitlyStoppedRef.current = true;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    speechRecognizer.abort();
    speechSynthesizer.stop();
    setIsContinuousVoice(false);
    isContinuousVoiceRef.current = false;
    setVoiceState('idle');
  }, []);

  const toggleListening = useCallback(() => {
    if (voiceState === 'speaking') {
      stopSpeaking();
      return;
    }
    if (isContinuousVoice || voiceState === 'listening') {
      stopContinuousVoice();
    } else {
      startContinuousVoice();
    }
  }, [voiceState, isContinuousVoice, stopSpeaking, stopContinuousVoice, startContinuousVoice]);

  const correctTranscript = useCallback(
    (newText: string) => {
      setTranscript(newText);
      const detection = detectLanguage(newText);
      if (detection.confidence > 0.7 && detection.detectedLanguage !== language) {
        updateLanguage(detection.detectedLanguage);
      }
    },
    [language, updateLanguage]
  );

  const clearTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }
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
    isContinuousVoice,
    startContinuousVoice,
    pauseContinuousVoice,
    stopContinuousVoice,
    fallbackVoiceNotice,
    clearFallbackVoiceNotice: () => setFallbackVoiceNotice(null),
    correctTranscript,
    clearTranscript,
  };
}
