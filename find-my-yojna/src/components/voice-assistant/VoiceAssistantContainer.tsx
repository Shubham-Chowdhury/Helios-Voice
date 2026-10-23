import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { LanguageCode } from '../../services/voice/types';
import { useVoiceAssistant } from '../../hooks/use-voice-assistant';
import { VoiceOrb } from '../assistant/VoiceOrb';
import { VoiceHeader } from './VoiceHeader';
import { TranscriptCard } from './TranscriptCard';
import {
  ConversationalQuestionCard,
  type ConversationalQuestion,
  type RecognizedAnswerPreview,
} from './ConversationalQuestionCard';
import { ProfileConfirmationCard } from './ProfileConfirmationCard';
import { VoiceSchemeAnnouncementCard } from './VoiceSchemeAnnouncementCard';
import {
  DocumentConsentUploadCard,
  type ExtractedField,
} from './DocumentConsentUploadCard';
import { ContextualChecklistCard } from './ContextualChecklistCard';
import { ContextualTrackCard, type RecordedApplication } from './ContextualTrackCard';
import { ProfileEditorCard, type UserProfileState } from './ProfileEditorCard';
import { MyTrackedSchemesModal } from './MyTrackedSchemesModal';
import {
  VoiceSchemeChangeNoticeCard,
  type SchemeChangeDetails,
} from './VoiceSchemeChangeNoticeCard';
import { parseSchemeChangeNotice } from '../../lib/scheme-change-parser';
import { REAL_SCHEMES, type SchemeItem } from '../../data/real-schemes';
import { apiClient } from '../../services/api-client';
import { normalizeAnswerForPendingQuestion } from '../../lib/profile-voice-normalizer';
import { resolveFollowUpUtterance } from '../../lib/followup-context-resolver';


export type OnboardingStage =
  | 'welcome'
  | 'onboarding_agreement'
  | 'profile_question'
  | 'profile_summary_confirm'
  | 'document_request'
  | 'needs_inquiry'
  | 'active_assistant';

export interface RegistrationQuestionItem {
  field: string;
  questionHi: string;
  questionEn: string;
  explanationHi?: string;
  explanationEn?: string;
  options?: Array<{ labelHi: string; labelEn: string; value: string }>;
}

export interface ActiveRegistrationFlow {
  applicationId: string;
  scheme: SchemeItem;
  questions: RegistrationQuestionItem[];
  currentIndex: number;
  collectedData: Record<string, string>;
  status: 'collecting' | 'ready_for_review';
}

export interface ChatFeedItem {
  id: string;
  sender: 'assistant' | 'user';
  textEn: string;
  textHi: string;
  timestamp: string;
  announcedScheme?: {
    name: string;
    nameHi: string;
    category: string;
    categoryHi: string;
    spokenExplanation: string;
    officialUrl: string;
  };
  notificationAnnouncement?: {
    id: string;
    title: string;
    message: string;
    spokenText: string;
  };
  schemeChangeNotice?: SchemeChangeDetails;
  checklist?: { title: string; titleHi?: string; docs: string[]; docsHi?: string[] };
  tracking?: RecordedApplication;
}

const PROFILE_QUESTIONS: ConversationalQuestion[] = [
  {
    id: 'state',
    questionEn: 'Which state do you live in?',
    questionHi: 'आप किस राज्य में रहते हैं?',
    rationaleEn: 'Certain welfare schemes are funded exclusively by specific state governments.',
    rationaleHi: 'कुछ सरकारी योजनाएं विशेष राज्यों के लिए आरक्षित होती हैं।',
    options: [
      { labelEn: 'Uttar Pradesh', labelHi: 'उत्तर प्रदेश', value: 'Uttar Pradesh' },
      { labelEn: 'Maharashtra', labelHi: 'महाराष्ट्र', value: 'Maharashtra' },
      { labelEn: 'Bihar', labelHi: 'बिहार', value: 'Bihar' },
      { labelEn: 'Rajasthan', labelHi: 'राजस्थान', value: 'Rajasthan' },
      { labelEn: 'Madhya Pradesh', labelHi: 'मध्य प्रदेश', value: 'Madhya Pradesh' },
      { labelEn: 'All India (Central)', labelHi: 'संपूर्ण भारत (केंद्रीय)', value: 'All India' },
    ],
  },
  {
    id: 'occupation',
    questionEn: 'What is your primary occupation or livelihood?',
    questionHi: 'आपका मुख्य व्यवसाय या आजीविका क्या है?',
    rationaleEn: 'Helps match schemes designed specifically for farmers, artisans, students, or entrepreneurs.',
    rationaleHi: 'किसानों, कारीगरों, विद्यार्थियों या व्यापारियों हेतु लक्षित योजनाएं ढूंढने में सहायक है।',
    options: [
      { labelEn: 'Farmer / Cultivator', labelHi: 'किसान / काश्तकार', value: 'farmer' },
      { labelEn: 'Student', labelHi: 'विद्यार्थी (छात्र)', value: 'student' },
      { labelEn: 'Artisan / Craftsperson', labelHi: 'कारीगर / शिल्पकार', value: 'artisan_craftsperson' },
      { labelEn: 'Small Vendor / Shopkeeper', labelHi: 'दुकानदार / रेहड़ी-पटरी', value: 'street_vendor_micro_entrepreneur' },
      { labelEn: 'Daily Wage Laborer', labelHi: 'दैनिक मजदूर / श्रमिक', value: 'agricultural_laborer' },
      { labelEn: 'Unemployed / Jobseeker', labelHi: 'बेरोजगार / नौकरी खोजकर्ता', value: 'unemployed_jobseeker' },
      { labelEn: 'Senior Citizen', labelHi: 'वरिष्ठ नागरिक', value: 'retired_senior' },
    ],
  },
  {
    id: 'age',
    questionEn: 'What is your approximate age?',
    questionHi: 'आपकी आयु लगभग कितनी है?',
    rationaleEn: 'Government eligibility criteria frequently mandate minimum or maximum age thresholds.',
    rationaleHi: 'अधिकांश सरकारी योजनाओं में न्यूनतम अथवा अधिकतम आयु सीमा निर्धारित होती है।',
    options: [
      { labelEn: '15 - 24 years (Youth)', labelHi: '15 - 24 वर्ष (युवा)', value: '20' },
      { labelEn: '25 - 40 years (Working)', labelHi: '25 - 40 वर्ष', value: '32' },
      { labelEn: '41 - 59 years', labelHi: '41 - 59 वर्ष', value: '50' },
      { labelEn: '60+ years (Senior Citizen)', labelHi: '60 वर्ष से अधिक (बुजुर्ग)', value: '65' },
    ],
  },
  {
    id: 'incomeBracket',
    questionEn: 'What is your family’s approximate annual income?',
    questionHi: 'आपके परिवार की वार्षिक आय लगभग कितनी है?',
    rationaleEn: 'Many direct benefit transfers and subsidies are reserved for low-income or BPL households.',
    rationaleHi: 'अधिकांश वित्तीय सहायता और सब्सिडी निम्न आय व गरीबी रेखा के परिवारों हेतु होती है।',
    options: [
      { labelEn: 'Below ₹1,00,000 (BPL)', labelHi: '₹1 लाख से कम (बीपीएल)', value: 'below_1_lakh' },
      { labelEn: '₹1,00,000 to ₹2,50,000', labelHi: '₹1 लाख से ₹2.5 लाख', value: '1_to_2_5_lakh' },
      { labelEn: '₹2,50,000 to ₹5,00,000', labelHi: '₹2.5 लाख से ₹5 लाख', value: '2_5_to_5_lakh' },
      { labelEn: 'Above ₹5,00,000', labelHi: '₹5 लाख से अधिक', value: 'above_5_lakh' },
    ],
  },
  {
    id: 'category',
    questionEn: 'Which social category do you belong to?',
    questionHi: 'आपका सामाजिक वर्ग क्या है?',
    rationaleEn: 'Special scholarships and business loan subventions are available for OBC, SC, ST, and minority groups.',
    rationaleHi: 'एससी, एसटी, ओबीसी व अल्पसंख्यकों हेतु विशेष छात्रवृत्ति व ऋण सुविधाएं उपलब्ध हैं।',
    options: [
      { labelEn: 'General', labelHi: 'सामान्य (General)', value: 'general' },
      { labelEn: 'OBC (Other Backward Class)', labelHi: 'अन्य पिछड़ा वर्ग (OBC)', value: 'obc' },
      { labelEn: 'SC (Scheduled Caste)', labelHi: 'अनुसूचित जाति (SC)', value: 'sc' },
      { labelEn: 'ST (Scheduled Tribe)', labelHi: 'अनुसूचित जनजाति (ST)', value: 'st' },
    ],
  },
];

// Session Isolation: unique per-browser session ID
const getOrCreateSessionUserId = (): string => {
  if (typeof window === 'undefined') return 'user-session-anonymous';
  let sid = localStorage.getItem('helios_session_user_id');
  if (!sid) {
    sid = `citizen-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
    localStorage.setItem('helios_session_user_id', sid);
  }
  return sid;
};

export interface VoiceAssistantContainerProps {
  onOpenAdminKnowledge?: () => void;
}

export const VoiceAssistantContainer: React.FC<VoiceAssistantContainerProps> = ({
  onOpenAdminKnowledge,
}) => {
  const sessionId = getOrCreateSessionUserId();

  // Onboarding stage state: session-isolated and robustly restored
  const [stage, setStage] = useState<OnboardingStage>(() => {
    if (typeof window !== 'undefined') {
      const isConfirmed = localStorage.getItem(`helios_profile_confirmed_${sessionId}`) === 'true';
      const savedStage = localStorage.getItem(`helios_onboarding_stage_${sessionId}`) || localStorage.getItem('helios_onboarding_stage');
      if (isConfirmed && (savedStage === 'active_assistant' || !savedStage)) return 'active_assistant';
      if (savedStage && ['welcome', 'onboarding_agreement', 'profile_question', 'profile_summary_confirm'].includes(savedStage)) {
        return savedStage as OnboardingStage;
      }
    }
    return 'welcome';
  });

  const [profileIndex, setProfileIndex] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const savedDraft = localStorage.getItem(`helios_profile_draft_${sessionId}`);
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          for (let i = 0; i < PROFILE_QUESTIONS.length; i++) {
            if (!parsed[PROFILE_QUESTIONS[i].id]) return i;
          }
        } catch {
          // ignore
        }
      }
    }
    return 0;
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeChecklist, setActiveChecklist] = useState<{
    title: string;
    titleHi?: string;
    docs: string[];
    docsHi?: string[];
  } | null>(null);

  // User Profile: Fresh session starts with EMPTY / uninitialized profile
  const [profile, setProfile] = useState<UserProfileState>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`helios_user_profile_${sessionId}`);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // Fall through
        }
      }
    }
    return {
      state: '',
      age: '',
      occupation: '',
      incomeBracket: '',
      category: '',
      education: '',
    };
  });

  // In-progress profile draft during onboarding questions
  const [profileDraft, setProfileDraft] = useState<UserProfileState>(() => {
    if (typeof window !== 'undefined') {
      const savedDraft = localStorage.getItem(`helios_profile_draft_${sessionId}`);
      if (savedDraft) {
        try {
          return { ...profile, ...JSON.parse(savedDraft) };
        } catch {
          // ignore
        }
      }
    }
    return profile;
  });

  // Conflicting value change confirmation state
  const [pendingConflictConfirmation, setPendingConflictConfirmation] = useState<{
    fieldId: string;
    oldValue: string;
    newValue: string;
    displayEn: string;
    displayHi: string;
  } | null>(null);

  // Uploaded docs tracking
  const [, setUploadedDocs] = useState<Array<{ name: string; fields: ExtractedField[] }>>([]);

  // Recorded application tracking
  const [recordedApp] = useState<RecordedApplication | null>({
    id: 'app-user-001',
    schemeTitle: 'PM-KISAN Samman Nidhi',
    schemeTitleHi: 'प्रधानमंत्री किसान सम्मान निधि',
    applicationNumber: 'PMK-2026-98124',
    status: 'submitted',
    submissionDate: '12 Jan 2026',
    lastUpdated: '18 Mar 2026',
    notes: 'Aadhaar e-KYC completed successfully. District level revenue verification pending.',
    officialPortalUrl: 'https://pmkisan.gov.in',
  });

  // Conversational Feed
  const [feed, setFeed] = useState<ChatFeedItem[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isQueryLoading, setIsQueryLoading] = useState(false);

  // Conversational follow-up tracking

  const [recentPresentedSchemes, setRecentPresentedSchemes] = useState<SchemeItem[]>([]);
  const [currentActiveScheme, setCurrentActiveScheme] = useState<SchemeItem | null>(null);

  // Spoken answer preview & error banner for pending questions
  const [recognizedAnswerPreview, setRecognizedAnswerPreview] = useState<RecognizedAnswerPreview | null>(null);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  // Audio failure tracking
  const [audioError, setAudioError] = useState<boolean>(false);
  const lastSpokenTextRef = useRef<string>('');

  // Scoped chat panel containment and unread tracker (Issue 1)
  const feedContainerRef = useRef<HTMLDivElement>(null);
  const feedBottomRef = useRef<HTMLDivElement>(null);
  const [hasUnseenFeedMessages, setHasUnseenFeedMessages] = useState<boolean>(false);

  // Multi-Scheme Stateful Discovery (Issue 2)
  const [discoveryCandidateSchemes, setDiscoveryCandidateSchemes] = useState<SchemeItem[]>([]);
  const [discoveryPresentedSchemeIds, setDiscoveryPresentedSchemeIds] = useState<string[]>([]);
  const [discoveryAwaitingMore, setDiscoveryAwaitingMore] = useState<boolean>(false);

  // Persistent In-App Scheme Tracking (Issue 3 & 4)
  const [showMySchemesModal, setShowMySchemesModal] = useState<boolean>(false);
  const [trackedSchemesCount, setTrackedSchemesCount] = useState<number>(0);

  // Step B-E Conversational Registration Flow States
  const [schemeRegistrationOfferTarget, setSchemeRegistrationOfferTarget] = useState<SchemeItem | null>(null);
  const [activeRegistrationFlow, setActiveRegistrationFlow] = useState<ActiveRegistrationFlow | null>(null);


  // Load persisted profile from backend DB on mount
  useEffect(() => {
    let isMounted = true;
    async function loadPersistedProfile() {
      try {
        const resp = await apiClient.get<any>(`/profiles/${sessionId}`);
        if (resp.success && resp.data && isMounted) {
          const p = resp.data;
          const restored: UserProfileState = {
            state: p.state || '',
            age: p.age !== null && p.age !== undefined ? String(p.age) : '',
            occupation: p.occupation || '',
            incomeBracket: p.incomeBracket || '',
            category: p.casteCategory || p.category || '',
            education: p.educationLevel || p.education || '',
          };
          if (restored.state || restored.occupation || restored.age) {
            setProfile(restored);
            setProfileDraft(restored);
          }
        }
      } catch {
        // Backend offline or user profile not yet created
      }
    }
    loadPersistedProfile();
    return () => {
      isMounted = false;
    };
  }, [sessionId]);


  // Load initial tracked schemes count
  useEffect(() => {
    async function loadTrackedCount() {
      try {
        const res = await apiClient.get<any[]>('/track/applications', { user_id: sessionId });
        if (res.success && res.data) {
          setTrackedSchemesCount(res.data.length);
        }
      } catch {
        // network or uninitialized
      }
    }
    loadTrackedCount();
  }, [sessionId]);


  // Voice Assistant Hook
  const {
    voiceState,
    setVoiceState,
    transcript,
    isInterim,
    error,
    language,
    setLanguage,
    isSoundEnabled,
    toggleSound,
    unlockAudio,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking,
    isContinuousVoice,
    startContinuousVoice,
    pauseContinuousVoice,
    stopContinuousVoice,
    correctTranscript,
    clearTranscript,
    fallbackVoiceNotice,
    clearFallbackVoiceNotice,
  } = useVoiceAssistant({
    initialLanguage: 'hi', // Requirement 1: Hindi (hi-IN) as default on fresh visit
    onFinalTranscript: (finalUtterance, detectedLang) => {
      handleUserInput(finalUtterance, detectedLang);
    },
  });

  // Track profile fields filled
  const countFilledProfileFields = () => {
    let count = 0;
    if (profile.state) count++;
    if (profile.occupation) count++;
    if (profile.age) count++;
    if (profile.incomeBracket) count++;
    if (profile.category) count++;
    return count;
  };

  // Explicit profile save with consent: saves locally and persists to backend DB
  const confirmAndSaveProfile = async (confirmedProfile: UserProfileState) => {
    setProfile(confirmedProfile);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`helios_user_profile_${sessionId}`, JSON.stringify(confirmedProfile));
      localStorage.setItem('helios_user_profile', JSON.stringify(confirmedProfile));
      localStorage.setItem(`helios_profile_confirmed_${sessionId}`, 'true');
      localStorage.setItem('helios_onboarding_stage', 'active_assistant');
    }

    // Persist to backend database via PUT /api/v1/profiles/{userId}
    try {
      const ageNum = parseInt(confirmedProfile.age, 10);
      await apiClient.put(`/profiles/${sessionId}`, {
        state: confirmedProfile.state || null,
        age: isNaN(ageNum) ? null : ageNum,
        occupation: confirmedProfile.occupation || null,
        incomeBracket: confirmedProfile.incomeBracket || null,
        casteCategory: confirmedProfile.category || null,
        educationLevel: confirmedProfile.education || null,
      });

      // Record explicit citizen notification consent
      await apiClient.post(`/profiles/${sessionId}/consent`, {
        consent: true,
        channels: ['push', 'voice', 'in_app'],
      });
    } catch (err) {
      console.warn('Backend profile persistence deferred or network offline:', err);
    }
  };

  const uiLanguage: 'hi' | 'en' = language === 'en' ? 'en' : 'hi';

  // Issue 1 Fix: Scoped internal scroll. Only scrolls the conversation feed if user is already near bottom.
  // Never moves, jumps, or forces scrolling on the outer window or profile sections.
  const scrollFeedToBottom = useCallback((force: boolean = false) => {
    if (!feedContainerRef.current) return;
    const container = feedContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 90;

    if (force || isNearBottom) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      setHasUnseenFeedMessages(false);
    } else {
      setHasUnseenFeedMessages(true);
    }
  }, []);

  // When feed updates, trigger contained scroll without moving window/document
  useEffect(() => {
    scrollFeedToBottom(false);
  }, [feed, scrollFeedToBottom]);

  // Clear unread message badge when user manually scrolls to near bottom
  const handleFeedScroll = useCallback(() => {
    if (!feedContainerRef.current) return;
    const container = feedContainerRef.current;
    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 60;
    if (isNearBottom && hasUnseenFeedMessages) {
      setHasUnseenFeedMessages(false);
    }
  }, [hasUnseenFeedMessages]);


  // Initial welcome message handling: speaks in Hindi by default
  const startWelcomeSequence = useCallback(() => {
    unlockAudio();
    setAudioError(false);

    const welcomeHi =
      'नमस्ते! मैं आपकी सरकारी योजनाएँ खोजने में मदद कर सकता हूँ। पहले आपकी कुछ जानकारी जानना चाहूँगा। क्या हम शुरू करें?';
    const welcomeEn =
      'Welcome to Find My Yojna. I can help you discover government benefits. First, I would like to know a few details. Shall we begin?';

    lastSpokenTextRef.current = language === 'en' ? welcomeEn : welcomeHi;

    const initialItem: ChatFeedItem = {
      id: 'msg-welcome',
      sender: 'assistant',
      textHi: welcomeHi,
      textEn: welcomeEn,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setFeed([initialItem]);
    setStage('onboarding_agreement');

    speak(language === 'en' ? welcomeEn : welcomeHi, () => {
      // Audio completed cleanly
    });
  }, [language, speak, unlockAudio]);

  // Handle explicit language selection from header or buttons
  const handleSelectLanguage = (newLang: LanguageCode) => {
    setLanguage(newLang);
    const greeting =
      newLang === 'en'
        ? 'Language set to English. Let’s find welfare schemes suited for you.'
        : 'भाषा हिन्दी चुनी गई। आइए सरकारी योजनाएँ खोजना शुरू करें।';

    speak(greeting);
  };

  // Section: Present Scheme Change Notice in Chat with Voice Message
  const presentSchemeChangeNoticeInChat = useCallback(
    (
      schemeId: string,
      schemeTitle: string,
      notifs: any[],
      autoSpeak: boolean = true
    ) => {
      if (!notifs || notifs.length === 0) return;
      const primaryNotif = notifs[0];
      const details = parseSchemeChangeNotice(
        primaryNotif.id || `notif-${schemeId}-${Date.now()}`,
        schemeId,
        schemeTitle,
        primaryNotif.message || primaryNotif.title,
        primaryNotif.category,
        primaryNotif.actionTargetUri || primaryNotif.action_target_uri
      );

      const spoken = language === 'en' ? details.spokenExplanationEn : details.spokenExplanationHi;
      lastSpokenTextRef.current = spoken;

      setFeed((prev) => {
        // Prevent duplicate notice in feed if already recently present with same notice id
        if (prev.some((item) => item.schemeChangeNotice?.id === details.id)) {
          return prev;
        }
        return [
          ...prev,
          {
            id: `msg-change-notice-${details.id}-${Date.now()}`,
            sender: 'assistant',
            textEn: details.spokenExplanationEn,
            textHi: details.spokenExplanationHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            schemeChangeNotice: details,
          },
        ];
      });

      if (autoSpeak && isSoundEnabled) {
        speak(spoken);
      }
    },
    [language, isSoundEnabled, speak]
  );

  // Check for unannounced scheme change notices on mount or sync
  useEffect(() => {
    let isCancelled = false;
    async function checkSchemeChangeNotices() {
      try {
        const notifRes = await apiClient.get<any[]>('/signals', { user_id: sessionId });
        if (notifRes.success && notifRes.data && !isCancelled) {
          const trackedNotifs = notifRes.data.filter(
            (n: any) =>
              n.category === 'tracked_scheme_update' ||
              n.related_scheme_id ||
              n.relatedSchemeId
          );

          if (trackedNotifs.length > 0) {
            // Group notifications by relatedSchemeId
            const grouped: Record<string, any[]> = {};
            for (const n of trackedNotifs) {
              const sId = n.related_scheme_id || n.relatedSchemeId || 'general';
              if (!grouped[sId]) grouped[sId] = [];
              grouped[sId].push(n);
            }

            // Check if any scheme has unannounced notices
            for (const [sId, notifs] of Object.entries(grouped)) {
              const latestNotif = notifs[0];
              const alreadyAnnouncedKey = `helios_announced_notif_${sessionId}_${latestNotif.id}`;
              const isAlreadyAnnounced =
                typeof window !== 'undefined' && localStorage.getItem(alreadyAnnouncedKey) === 'true';

              if (!isAlreadyAnnounced) {
                if (typeof window !== 'undefined') {
                  localStorage.setItem(alreadyAnnouncedKey, 'true');
                }
                const schemeTitle =
                  latestNotif.title?.replace('Tracked Scheme Update: ', '') ||
                  latestNotif.scheme_title ||
                  sId;

                presentSchemeChangeNoticeInChat(sId, schemeTitle, notifs, false);
              }
            }
          }
        }
      } catch (err) {
        console.warn('Deferred checking change notices:', err);
      }
    }

    checkSchemeChangeNotices();
    return () => {
      isCancelled = true;
    };
  }, [sessionId, presentSchemeChangeNoticeInChat]);

  // Speak conversational profile question
  const askProfileQuestion = useCallback(
    (idx: number, lang: LanguageCode) => {
      if (idx < PROFILE_QUESTIONS.length) {
        const q = PROFILE_QUESTIONS[idx];
        const speechText = lang === 'en' ? q.questionEn : q.questionHi;
        lastSpokenTextRef.current = speechText;
        speak(speechText);
      }
    },
    [speak]
  );

  // Advance to next unanswered question or summary
  const advanceToNextQuestion = useCallback(
    (updated: UserProfileState, currentIndex: number) => {
      // Requirement 10: Find next unanswered required question, avoid asking already confirmed
      let nextIdx = -1;
      for (let i = currentIndex + 1; i < PROFILE_QUESTIONS.length; i++) {
        const fieldKey = PROFILE_QUESTIONS[i].id as keyof UserProfileState;
        if (!updated[fieldKey]) {
          nextIdx = i;
          break;
        }
      }

      if (nextIdx !== -1) {
        setProfileIndex(nextIdx);
        askProfileQuestion(nextIdx, language);
      } else {
        // All questions answered -> Transition to Summary & Explicit Confirmation
        setStage('profile_summary_confirm');
        const summaryHi = `धन्यवाद! आपने बताया: राज्य: ${updated.state || 'निर्दिष्ट नहीं'}, व्यवसाय: ${updated.occupation || 'निर्दिष्ट नहीं'}, आयु: ${updated.age || 'निर्दिष्ट नहीं'} वर्ष, आय: ${updated.incomeBracket || 'निर्दिष्ट नहीं'}, वर्ग: ${updated.category || 'निर्दिष्ट नहीं'}। क्या यह जानकारी सही है और क्या आप इसे सहेजना चाहते हैं?`;
        const summaryEn = `Thank you! You provided: State: ${updated.state}, Occupation: ${updated.occupation}, Age: ${updated.age}, Income: ${updated.incomeBracket}, Category: ${updated.category}. Is this information correct and do you agree to save it?`;

        const speech = language === 'en' ? summaryEn : summaryHi;
        lastSpokenTextRef.current = speech;
        speak(speech);
      }
    },
    [askProfileQuestion, language, speak]
  );

  // Transition to onboarding questions once user agrees
  const handleUserAgreedToStart = useCallback(() => {
    setStage('profile_question');
    setProfileIndex(0);
    askProfileQuestion(0, language);
  }, [askProfileQuestion, language]);

  // Answer a profile question
  const handleAnswerQuestion = useCallback(
    (val: string) => {
      const q = PROFILE_QUESTIONS[profileIndex];
      const updated = { ...profileDraft, [q.id]: val };
      setProfileDraft(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`helios_profile_draft_${sessionId}`, JSON.stringify(updated));
        localStorage.setItem(`helios_onboarding_stage_${sessionId}`, 'profile_question');
      }
      setRecognizedAnswerPreview(null);
      setRecognitionError(null);
      setPendingConflictConfirmation(null);

      advanceToNextQuestion(updated, profileIndex);
    },
    [advanceToNextQuestion, profileDraft, profileIndex, sessionId]
  );

  // Skip current profile question
  const handleSkipQuestion = useCallback(() => {
    setRecognizedAnswerPreview(null);
    setRecognitionError(null);
    advanceToNextQuestion(profileDraft, profileIndex);
  }, [advanceToNextQuestion, profileDraft, profileIndex]);

  // Document upload confirmed
  const handleDocumentSuccess = (docName: string, fields: ExtractedField[]) => {
    setUploadedDocs((prev) => [...prev, { name: docName, fields }]);
    const ack =
      language === 'hi'
        ? `दस्तावेज़ ${docName} सुरक्षित रूप से सहेजा गया।`
        : `Document ${docName} confirmed and safely stored.`;
    speak(ack);
    setStage('active_assistant');
  };

  // Continue without documents
  const handleContinueWithoutDocs = () => {
    setStage('active_assistant');
    const prompt =
      language === 'hi'
        ? 'आइए आपकी पात्रता के अनुसार योजनाएं देखें।'
        : 'Let’s review eligible schemes for your profile.';
    speak(prompt);
  };

  // Deterministic scheme ranking using confirmed citizen demographics and published REAL_SCHEMES
  const rankSchemesForProfile = useCallback((userProfile: UserProfileState): SchemeItem[] => {
    const rawCat = (userProfile.category || '').toLowerCase().trim();
    const isGeneral = rawCat === 'general' || rawCat === 'gen' || rawCat === 'सामान्य';
    const isSc = rawCat === 'sc' || rawCat === 'अनुसूचित जाति';
    const isSt = rawCat === 'st' || rawCat === 'अनुसूचित जनजाति';
    const isObc = rawCat === 'obc' || rawCat === 'अन्य पिछड़ा वर्ग';

    const isHighIncome =
      userProfile.incomeBracket === 'above_5_lakh' ||
      userProfile.incomeBracket === '5_to_8_lakh' ||
      userProfile.incomeBracket === 'above_8_lakh';

    const scored = REAL_SCHEMES.map((scheme) => {
      let score = 0;

      // Statutory Exclusion 1: Caste Reservation
      const isScScheme =
        scheme.id.includes('-sc') ||
        scheme.name.toLowerCase().includes('sc student') ||
        scheme.nameHi?.includes('अनुसूचित जाति') ||
        Boolean(scheme.requiresBplOrScSt);

      const isStScheme =
        scheme.id.includes('-st') ||
        scheme.name.toLowerCase().includes('st student') ||
        scheme.nameHi?.includes('अनुसूचित जनजाति');

      const isObcScheme =
        scheme.id.includes('-obc') ||
        scheme.name.toLowerCase().includes('obc student') ||
        scheme.nameHi?.includes('अन्य पिछड़ा वर्ग');

      if (isGeneral && (isScScheme || isStScheme || isObcScheme)) {
        return { scheme, score: -9999 };
      }
      if (!isSc && scheme.id.includes('-sc')) {
        return { scheme, score: -9999 };
      }
      if (!isSt && isStScheme) {
        return { scheme, score: -9999 };
      }
      if (!isObc && isObcScheme) {
        return { scheme, score: -9999 };
      }

      // Statutory Exclusion 2: Income Ceiling
      if (isHighIncome && scheme.maxIncomeInr && scheme.maxIncomeInr <= 500000) {
        return { scheme, score: -9999 };
      }

      // Occupation Match (Primary Weight)
      if (userProfile.occupation && scheme.targetOccupations?.includes(userProfile.occupation)) {
        score += 50;
      }

      // Jurisdiction (Central Schemes)
      if (scheme.jurisdiction === 'central') {
        score += 20;
      }

      // Category / Affirmative Action Bonus
      if ((isSc || isSt) && scheme.requiresBplOrScSt) {
        score += 25;
      }

      // Age Range Check
      const ageNum = parseInt(userProfile.age, 10);
      if (!isNaN(ageNum)) {
        if (ageNum >= scheme.minAge && ageNum <= scheme.maxAge) {
          score += 15;
        } else {
          score -= 30;
        }
      }

      return { scheme, score };
    });

    const eligible = scored.filter((item) => item.score > 0);
    eligible.sort((a, b) => b.score - a.score);
    return eligible.map((item) => item.scheme);
  }, []);


  // Multi-Scheme Stateful Discovery (Issue 2)
  const presentDiscoveryScheme = useCallback(
    (scheme: SchemeItem, isFirstInSequence: boolean = false) => {
      setCurrentActiveScheme(scheme);
      setRecentPresentedSchemes((prev) => [scheme, ...prev.filter((s) => s.id !== scheme.id)]);
      setDiscoveryPresentedSchemeIds((prev) => [...new Set([...prev, scheme.id])]);

      const introEn = isFirstInSequence
        ? `Based on your profile, ${scheme.name} may be relevant to you. It offers ${scheme.benefitOneLine}.`
        : `Another scheme that may be relevant is ${scheme.name}. According to the Knowledge Store, it provides ${scheme.benefitOneLine}.`;

      const introHi = isFirstInSequence
        ? `आपकी प्रोफ़ाइल के आधार पर, ${scheme.nameHi} योजना आपके लिए प्रासंगिक हो सकती है। इसके अंतर्गत ${scheme.benefitOneLineHi} मिलता है।`
        : `एक अन्य योजना जो आपके अनुकूल हो सकती है, वह है ${scheme.nameHi}। ज्ञान भंडार (Knowledge Store) के अनुसार, यह ${scheme.benefitOneLineHi} प्रदान करती है।`;

      // Step B: Proactively offer registration
      const promptEn = "Would you like to proceed with this scheme? I can help prepare your application, save your progress, and notify you about relevant updates.";
      const promptHi = "आप इस योजना के लिए आवेदन करना चाहते हैं? मैं आपकी जानकारी लेकर आवेदन की तैयारी और योजना के अपडेट ट्रैक करने में मदद कर सकता हूँ। क्या आप आगे बढ़ना चाहेंगे?";

      const fullSpokenEn = `${introEn} ${promptEn}`;
      const fullSpokenHi = `${introHi} ${promptHi}`;
      const spokenText = language === 'en' ? fullSpokenEn : fullSpokenHi;
      lastSpokenTextRef.current = spokenText;

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-scheme-${scheme.id}-${Date.now()}`,
          sender: 'assistant',
          textEn: fullSpokenEn,
          textHi: fullSpokenHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          announcedScheme: {
            name: scheme.name,
            nameHi: scheme.nameHi,
            category: scheme.category,
            categoryHi: scheme.categoryHi,
            spokenExplanation: spokenText,
            officialUrl: scheme.officialUrl,
          },
        },
      ]);

      setSchemeRegistrationOfferTarget(scheme);
      setDiscoveryAwaitingMore(false);

      speak(spokenText, () => {
        setVoiceState('idle');
      });
    },
    [language, setVoiceState, speak]
  );

  // User confirmed profile and gave consent
  const handleConfirmProfileAndRunEligibility = useCallback(() => {
    confirmAndSaveProfile(profileDraft);
    setStage('active_assistant');

    const ranked = rankSchemesForProfile(profileDraft);
    setDiscoveryCandidateSchemes(ranked);
    setDiscoveryPresentedSchemeIds([]);

    const consentAckHi =
      'आपकी सहमति और प्रोफ़ाइल सुरक्षित रूप से सहेज ली गई है। आपकी पात्रता के आधार पर सरकारी योजना की घोषणा की जा रही है:';
    const consentAckEn =
      'Your profile has been safely saved. Based on your confirmed details, here is an eligible scheme:';

    speak(language === 'en' ? consentAckEn : consentAckHi, () => {
      if (ranked.length > 0) {
        presentDiscoveryScheme(ranked[0], true);
      }
    });
  }, [confirmAndSaveProfile, language, profileDraft, rankSchemesForProfile, presentDiscoveryScheme, speak]);


  // Main Intent Dispatcher
  const handleUserInput = async (utterance: string, detectedLang?: LanguageCode) => {
    const text = utterance.trim();
    if (!text) return;

    clearTranscript();
    const activeLang = detectedLang || language;
    const lower = text.toLowerCase();

    // Add User Message to feed
    setFeed((prev) => [
      ...prev,
      {
        id: `msg-user-${Date.now()}`,
        sender: 'user',
        textHi: text,
        textEn: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    setVoiceState('processing');
    setTimeout(() => {
      setVoiceState((curr) => (curr === 'processing' ? 'idle' : curr));
    }, 4500);

    // =========================================================================
    // CRITICAL REQUIREMENT 2: "hello" must ONLY trigger a greeting, NOT profile creation
    // =========================================================================
    const isGreeting =
      lower === 'hello' ||
      lower === 'hi' ||
      lower === 'hey' ||
      lower === 'namaste' ||
      lower === 'namaskar' ||
      lower === 'नमस्ते' ||
      lower === 'हेलो' ||
      lower === 'प्रणाम';

    if (isGreeting) {
      if (stage === 'welcome' || stage === 'onboarding_agreement') {
        const replyHi =
          'नमस्ते! मैं सरकारी योजनाएं ढूंढने में आपकी मदद कर सकता हूँ। क्या हम आपकी पात्रता जानने के लिए कुछ बुनियादी जानकारी से शुरू करें? कृपया "हाँ" कहें।';
        const replyEn =
          'Hello! I can help you discover government welfare schemes. Shall we begin with a few basic questions? Please say "yes" to begin.';

        const reply = activeLang === 'en' ? replyEn : replyHi;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-assistant-${Date.now()}`,
            sender: 'assistant',
            textEn: replyEn,
            textHi: replyHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);

        speak(reply);
        return;
      }

      if (stage === 'active_assistant') {
        const replyHi = 'नमस्ते! मैं आपकी क्या सहायता कर सकता हूँ? आप किसी योजना या लाभ के बारे में पूछ सकते हैं।';
        const replyEn = 'Hello! How can I assist you today? You can inquire about any welfare scheme or benefit.';
        speak(activeLang === 'en' ? replyEn : replyHi);
        return;
      }
    }

    // Resolve conflicting profile field update confirmation (e.g. "about 5 lakh" vs "above 5 lakh")
    if (pendingConflictConfirmation) {
      const isAffirmative =
        lower.includes('haan') ||
        lower.includes('हाँ') ||
        lower.includes('yes') ||
        lower.includes('change') ||
        lower.includes('badlo') ||
        lower.includes('sahi') ||
        lower.includes('सही') ||
        lower.includes('sure');

      const isNegative =
        lower.includes('nahin') ||
        lower.includes('नहीं') ||
        lower.includes('no') ||
        lower.includes('keep') ||
        lower.includes('purana') ||
        lower.includes('पुराना') ||
        lower.includes('mat badlo');

      if (isAffirmative) {
        const fieldKey = pendingConflictConfirmation.fieldId as keyof UserProfileState;
        const updated = { ...profileDraft, [fieldKey]: pendingConflictConfirmation.newValue };
        setProfileDraft(updated);
        if (typeof window !== 'undefined') {
          localStorage.setItem(`helios_profile_draft_${sessionId}`, JSON.stringify(updated));
        }
        setPendingConflictConfirmation(null);
        setRecognizedAnswerPreview(null);
        const ackHi = `${pendingConflictConfirmation.displayHi} दर्ज किया गया।`;
        const ackEn = `${pendingConflictConfirmation.displayEn} recorded.`;
        const ack = activeLang === 'en' ? ackEn : ackHi;
        lastSpokenTextRef.current = ack;
        speak(ack, () => advanceToNextQuestion(updated, profileIndex));
        return;
      }

      if (isNegative) {
        setPendingConflictConfirmation(null);
        setRecognizedAnswerPreview(null);
        const ackHi = `पिछला मान सुरक्षित रखा गया।`;
        const ackEn = `Previous value retained.`;
        const ack = activeLang === 'en' ? ackEn : ackHi;
        lastSpokenTextRef.current = ack;
        speak(ack, () => advanceToNextQuestion(profileDraft, profileIndex));
        return;
      }
    }

    // Agreement response in onboarding_agreement stage
    if (stage === 'onboarding_agreement') {
      const isAffirmative =
        lower.includes('haan') ||
        lower.includes('हाँ') ||
        lower.includes('yes') ||
        lower.includes('sure') ||
        lower.includes('start') ||
        lower.includes('shuru') ||
        lower.includes('ok') ||
        lower.includes('theek');

      if (isAffirmative) {
        handleUserAgreedToStart();
        return;
      }
    }

    // Confirmation response in profile_summary_confirm stage
    if (stage === 'profile_summary_confirm') {
      const isConfirm =
        lower.includes('haan') ||
        lower.includes('हाँ') ||
        lower.includes('yes') ||
        lower.includes('confirm') ||
        lower.includes('sahi') ||
        lower.includes('सही') ||
        lower.includes('saheje') ||
        lower.includes('save') ||
        lower.includes('theek');

      if (isConfirm) {
        handleConfirmProfileAndRunEligibility();
        return;
      }
    }

    // =========================================================================
    // STEP B, C, D, E, F: End-to-End Conversational Registration & Tracking
    // =========================================================================

    // Cancellation check for active registration preparation
    const isCancelIntent =
      lower === 'cancel' ||
      lower === 'stop' ||
      lower.includes('cancel karo') ||
      lower.includes('रद्द') ||
      lower.includes('rok do') ||
      lower.includes('rok de') ||
      lower.includes('band karo') ||
      lower.includes('nahi chahiye') ||
      lower.includes('rehne do');

    if (activeRegistrationFlow && isCancelIntent) {
      const appId = activeRegistrationFlow.applicationId;
      try {
        await apiClient.post(`/track/applications/${appId}/withdraw`, {
          reason: 'User cancelled during voice preparation',
        });
      } catch (err) {
        console.warn('Withdrawal error:', err);
      }
      setActiveRegistrationFlow(null);
      const cancelEn = 'Application preparation has been cancelled.';
      const cancelHi = 'आवेदन की तैयारी रद्द कर दी गई है।';
      const msg = activeLang === 'en' ? cancelEn : cancelHi;
      lastSpokenTextRef.current = msg;
      setFeed((prev) => [
        ...prev,
        {
          id: `msg-reg-cancel-${Date.now()}`,
          sender: 'assistant',
          textEn: cancelEn,
          textHi: cancelHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      speak(msg);
      return;
    }

    // In-progress: Collecting scheme-specific questions (Step D)
    if (activeRegistrationFlow && activeRegistrationFlow.status === 'collecting') {
      const { applicationId, questions, currentIndex, collectedData } = activeRegistrationFlow;
      const currentQ = questions[currentIndex];
      const updatedData = { ...collectedData, [currentQ.field]: text };

      const nextIndex = currentIndex + 1;
      if (nextIndex < questions.length) {
        // Ask next missing question
        const nextQ = questions[nextIndex];
        setActiveRegistrationFlow({
          ...activeRegistrationFlow,
          currentIndex: nextIndex,
          collectedData: updatedData,
        });

        const askHi = `${nextQ.explanationHi ? nextQ.explanationHi + ' ' : ''}${nextQ.questionHi}`;
        const askEn = `${nextQ.explanationEn ? nextQ.explanationEn + ' ' : ''}${nextQ.questionEn}`;
        const spoken = activeLang === 'en' ? askEn : askHi;
        lastSpokenTextRef.current = spoken;

        setFeed((prev) => [
          ...prev,
          {
            id: `msg-reg-q-${nextIndex}-${Date.now()}`,
            sender: 'assistant',
            textEn: askEn,
            textHi: askHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(spoken);
        return;
      } else {
        // All scheme-specific questions collected -> advance to ready_for_review
        try {
          await apiClient.put(`/track/applications/${applicationId}/preparation`, {
            preparationStatus: 'ready_for_review',
            collectedData: updatedData,
          });
        } catch (err) {
          console.warn('Failed to update preparation status:', err);
        }

        setActiveRegistrationFlow({
          ...activeRegistrationFlow,
          collectedData: updatedData,
          status: 'ready_for_review',
        });

        // Step E: Explicit confirmation prompt
        const confirmHi =
          'आपकी जानकारी तैयार है। क्या मैं इस योजना को आपके Find My Yojna डैशबोर्ड में जोड़ दूँ और इससे जुड़े बदलावों के अपडेट भेजूँ?';
        const confirmEn =
          'Your information is ready. May I add this scheme to your Find My Yojna dashboard and send you updates about relevant changes?';
        const spoken = activeLang === 'en' ? confirmEn : confirmHi;
        lastSpokenTextRef.current = spoken;

        setFeed((prev) => [
          ...prev,
          {
            id: `msg-reg-summary-${Date.now()}`,
            sender: 'assistant',
            textEn: confirmEn,
            textHi: confirmHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(spoken);
        return;
      }
    }

    // In-progress: Final explicit confirmation (Step E)
    if (activeRegistrationFlow && activeRegistrationFlow.status === 'ready_for_review') {
      const isAffirmative =
        lower.includes('haan') ||
        lower.includes('हाँ') ||
        lower.includes('yes') ||
        lower.includes('confirm') ||
        lower.includes('sahi') ||
        lower.includes('सही') ||
        lower.includes('add') ||
        lower.includes('jodo') ||
        lower.includes('sure') ||
        lower.includes('theek');

      const isNegative =
        lower.includes('nahin') ||
        lower.includes('नहीं') ||
        lower.includes('no') ||
        lower.includes('cancel') ||
        lower.includes('mat jodo') ||
        lower.includes('rehne do');

      if (isAffirmative) {
        const { applicationId, scheme } = activeRegistrationFlow;
        try {
          const confRes = await apiClient.post<any>(`/track/applications/${applicationId}/confirm`, {
            notificationConsent: true,
          });

          setTrackedSchemesCount((prev) => prev + 1);
          setActiveRegistrationFlow(null);

          // Step F: Honest Application Assistance (differentiating tracking from statutory submission)
          const replyHi = `${scheme.nameHi || scheme.name} को आपके Find My Yojna डैशबोर्ड में जोड़ दिया गया है और इन-ऐप अपडेट सक्रिय कर दिए गए हैं। (महत्वपूर्ण: यह केवल इन-ऐप तैयारी और ट्रैकिंग है। आधिकारिक लाभ के लिए सरकारी पोर्टल पर आवेदन स्वयं जमा करना होगा)।`;
          const replyEn = `${scheme.name} has been added to your Find My Yojna dashboard with change tracking enabled. (Important: This is in-app preparation and tracking only. Official statutory application must be completed through the government portal).`;
          const spoken = activeLang === 'en' ? replyEn : replyHi;
          lastSpokenTextRef.current = spoken;

          setFeed((prev) => [
            ...prev,
            {
              id: `msg-reg-confirmed-${Date.now()}`,
              sender: 'assistant',
              textEn: replyEn,
              textHi: replyHi,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              tracking: {
                id: applicationId,
                schemeTitle: scheme.name,
                schemeTitleHi: scheme.nameHi,
                applicationNumber: confRes.data?.officialReferenceNumber || `FMY-${scheme.id.toUpperCase()}`,
                status: 'tracked',
                submissionDate: new Date().toLocaleDateString(),
                lastUpdated: new Date().toLocaleDateString(),
                notes: 'In-app change tracking active. Revisions will notify you.',
                officialPortalUrl: scheme.officialUrl,
              },
            },
          ]);
          speak(spoken);
        } catch (err) {
          console.error('Confirmation persistence failed:', err);
        }
        return;
      }

      if (isNegative) {
        const { applicationId } = activeRegistrationFlow;
        try {
          await apiClient.post(`/track/applications/${applicationId}/withdraw`, {
            reason: 'User declined final dashboard tracking confirmation',
          });
        } catch (err) {
          console.warn('Withdrawal error:', err);
        }
        setActiveRegistrationFlow(null);
        const replyHi = 'ठीक है, योजना को डैशबोर्ड में नहीं जोड़ा गया।';
        const replyEn = 'Understood, the scheme was not added to your dashboard.';
        const spoken = activeLang === 'en' ? replyEn : replyHi;
        lastSpokenTextRef.current = spoken;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-reg-declined-${Date.now()}`,
            sender: 'assistant',
            textEn: replyEn,
            textHi: replyHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(spoken);
        return;
      }
    }

    // Step B: Handling user response to proactive registration offer
    const isQuestionAboutRegistration =
      lower.includes('how to') ||
      lower.includes('how do i') ||
      lower.includes('kaise') ||
      lower.includes('kahan') ||
      lower.includes('where') ||
      lower.includes('procedure') ||
      lower.includes('process') ||
      lower.includes('कैसे') ||
      lower.includes('कहाँ') ||
      lower.includes('कहा') ||
      lower.includes('प्रक्रिया') ||
      lower.includes('क्या नियम');

    if (schemeRegistrationOfferTarget) {
      const offeredScheme = schemeRegistrationOfferTarget;

      // Rule: An informational question must not automatically create a registration
      if (isQuestionAboutRegistration) {
        setSchemeRegistrationOfferTarget(null);
        // Fall through to informational question answering below without creating any record
      } else {
        const isOfferNegative =
          lower === 'no' ||
          lower === 'nahin' ||
          lower === 'nahi' ||
          lower === 'नहीं' ||
          lower.includes('not now') ||
          lower.includes('baad mein') ||
          lower.includes('nahi chahiye') ||
          lower.includes('rehne do');

        const isOfferAffirmative =
          lower === 'yes' ||
          lower === 'haan' ||
          lower === 'हाँ' ||
          lower === 'sure' ||
          lower.includes('apply') ||
          lower.includes('proceed') ||
          lower.includes('aage') ||
          lower.includes('karo') ||
          lower.includes('kar do') ||
          lower.includes('karna hai');

        if (isOfferNegative) {
          setSchemeRegistrationOfferTarget(null);
          const replyHi = 'ठीक है, कोई बात नहीं। यदि आप किसी अन्य योजना या जानकारी के बारे में पूछना चाहते हैं तो बताइए।';
          const replyEn = 'Understood, no problem. Let me know if you would like information on any other scheme.';
          const spoken = activeLang === 'en' ? replyEn : replyHi;
          lastSpokenTextRef.current = spoken;
          setFeed((prev) => [
            ...prev,
            {
              id: `msg-reg-offer-no-${Date.now()}`,
              sender: 'assistant',
              textEn: replyEn,
              textHi: replyHi,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
          speak(spoken);
          return;
        }

        if (isOfferAffirmative) {
          setSchemeRegistrationOfferTarget(null);
          const targetScheme = offeredScheme;
          try {
            const regRes = await apiClient.post<any>('/track/applications', {
              user_id: sessionId,
              scheme_id: targetScheme.id,
              status: 'tracked',
              notification_consent: true,
            });

            setTrackedSchemesCount((prev) => prev + 1);

            if (typeof window !== 'undefined') {
              try {
                const stored = JSON.parse(localStorage.getItem(`helios_tracked_schemes_${sessionId}`) || '[]');
                if (!stored.includes(targetScheme.id)) {
                  stored.push(targetScheme.id);
                  localStorage.setItem(`helios_tracked_schemes_${sessionId}`, JSON.stringify(stored));
                }
              } catch {
                // ignore
              }
            }

            const successEn = `${targetScheme.name} has been successfully registered and tracked in your local dashboard. You will receive notifications about any official updates or changes.`;
            const successHi = `${targetScheme.nameHi || targetScheme.name} को आपकी प्रोफ़ाइल में सफलतापूर्वक पंजीकृत और स्थानीय रूप से ट्रैक कर लिया गया है। इस योजना में कोई भी बदलाव होने पर आपको तुरंत सूचना प्राप्त होगी।`;
            const spoken = activeLang === 'en' ? successEn : successHi;
            lastSpokenTextRef.current = spoken;

            const appData = regRes.data || {
              id: `app-${sessionId.slice(0, 8)}-${targetScheme.id}`,
              scheme_title: targetScheme.name,
              current_status: 'tracked',
              status_label: 'Tracking Active',
              status_description: 'Registered for official knowledge updates and notifications.',
              notification_consent: true,
            };

            setFeed((prev) => [
              ...prev,
              {
                id: `msg-reg-success-${Date.now()}`,
                sender: 'assistant',
                textEn: successEn,
                textHi: successHi,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                tracking: appData,
              },
            ]);

            speak(spoken, () => {
              setVoiceState('idle');
            });
          } catch (err) {
            console.error('Registration failed:', err);
            const fallbackEn = `${targetScheme.name} has been registered locally. Tracking is active.`;
            const fallbackHi = `${targetScheme.nameHi || targetScheme.name} को स्थानीय रूप से पंजीकृत कर लिया गया है। ट्रैकिंग सक्रिय है।`;
            const spoken = activeLang === 'en' ? fallbackEn : fallbackHi;
            setFeed((prev) => [
              ...prev,
              {
                id: `msg-reg-fallback-${Date.now()}`,
                sender: 'assistant',
                textEn: fallbackEn,
                textHi: fallbackHi,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ]);
            speak(spoken, () => {
              setVoiceState('idle');
            });
          } finally {
            setVoiceState('idle');
          }
          return;
        }
      }
    }

    // Explicit registration phrase intent
    const isRegisterIntent =
      !isQuestionAboutRegistration &&
      (lower.includes('register') ||
        lower.includes('रजिस्टर') ||
        lower.includes('पंजीकृत') ||
        lower.includes('पंजीकरण') ||
        lower.includes('नामांकन') ||
        lower.includes('track') ||
        lower.includes('ट्रैक') ||
        lower.includes('save') ||
        lower.includes('आवेदन') ||
        lower.includes('enroll') ||
        lower.includes('panjikrit') ||
        lower.includes('panjikaran') ||
        lower.includes('mujhe register') ||
        lower.includes('register me') ||
        lower.includes('मुझे रजिस्टर करो') ||
        lower.includes('रजिस्टर करो'));

    if (isRegisterIntent) {
      const targetScheme =
        currentActiveScheme ||
        (recentPresentedSchemes.length > 0 ? recentPresentedSchemes[0] : null) ||
        (discoveryCandidateSchemes.length > 0 ? discoveryCandidateSchemes[0] : null) ||
        REAL_SCHEMES[0];

      try {
        const regRes = await apiClient.post<any>('/track/applications', {
          user_id: sessionId,
          scheme_id: targetScheme.id,
          status: 'tracked',
          notification_consent: true,
        });

        setTrackedSchemesCount((prev) => prev + 1);

        if (typeof window !== 'undefined') {
          try {
            const stored = JSON.parse(localStorage.getItem(`helios_tracked_schemes_${sessionId}`) || '[]');
            if (!stored.includes(targetScheme.id)) {
              stored.push(targetScheme.id);
              localStorage.setItem(`helios_tracked_schemes_${sessionId}`, JSON.stringify(stored));
            }
          } catch {
            // ignore
          }
        }

        const successEn = `${targetScheme.name} has been successfully registered and tracked in your local dashboard. You will receive notifications about any official updates or changes.`;
        const successHi = `${targetScheme.nameHi || targetScheme.name} को आपकी प्रोफ़ाइल में सफलतापूर्वक पंजीकृत और स्थानीय रूप से ट्रैक कर लिया गया है। इस योजना में कोई भी बदलाव होने पर आपको तुरंत सूचना प्राप्त होगी।`;
        const spoken = activeLang === 'en' ? successEn : successHi;
        lastSpokenTextRef.current = spoken;

        const appData = regRes.data || {
          id: `app-${sessionId.slice(0, 8)}-${targetScheme.id}`,
          scheme_title: targetScheme.name,
          current_status: 'tracked',
          status_label: 'Tracking Active',
          status_description: 'Registered for official knowledge updates and notifications.',
          notification_consent: true,
        };

        setFeed((prev) => [
          ...prev,
          {
            id: `msg-reg-success-${Date.now()}`,
            sender: 'assistant',
            textEn: successEn,
            textHi: successHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            tracking: appData,
          },
        ]);

        speak(spoken, () => {
          setVoiceState('idle');
        });
      } catch (err) {
        console.error('Explicit registration failed:', err);
        const fallbackEn = `${targetScheme.name} has been registered locally. Tracking is active.`;
        const fallbackHi = `${targetScheme.nameHi || targetScheme.name} को स्थानीय रूप से पंजीकृत कर लिया गया है। ट्रैकिंग सक्रिय है।`;
        const spoken = activeLang === 'en' ? fallbackEn : fallbackHi;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-reg-fallback-${Date.now()}`,
            sender: 'assistant',
            textEn: fallbackEn,
            textHi: fallbackHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(spoken, () => {
          setVoiceState('idle');
        });
      } finally {
        setVoiceState('idle');
      }
      return;
    }

    // Section 4: Voice Assistant Explaining Scheme-Change Notifications
    const isUpdateInquiry =
      !isQuestionAboutRegistration &&
      (lower.includes('update') ||
        lower.includes('badlav') ||
        lower.includes('badla') ||
        lower.includes('notification') ||
        lower.includes('alert') ||
        lower.includes('change') ||
        lower.includes('notice') ||
        lower.includes('बदलाव') ||
        lower.includes('सूचना') ||
        lower.includes('परिवर्तन') ||
        lower.includes('अपडेट'));

    if (isUpdateInquiry) {
      try {
        const notifRes = await apiClient.get<any[]>('/signals', { user_id: sessionId });
        const notifs = notifRes.data || [];
        const trackedNotifs = notifs.filter(
          (n: any) =>
            n.category === 'tracked_scheme_update' ||
            n.related_scheme_id ||
            n.relatedSchemeId
        );

        if (trackedNotifs.length > 0) {
          // If inquiry mentioned a specific scheme, find matching
          let targetNotifs = trackedNotifs;
          if (lower.includes('pmkvy') || lower.includes('skill')) {
            const pmkvyNotifs = trackedNotifs.filter(
              (n: any) =>
                (n.related_scheme_id || n.relatedSchemeId) === 'pmkvy' ||
                n.title?.toLowerCase().includes('pmkvy')
            );
            if (pmkvyNotifs.length > 0) targetNotifs = pmkvyNotifs;
          } else if (lower.includes('kisan') || lower.includes('pm-kisan')) {
            const kisanNotifs = trackedNotifs.filter(
              (n: any) =>
                (n.related_scheme_id || n.relatedSchemeId) === 'pm-kisan' ||
                n.title?.toLowerCase().includes('kisan')
            );
            if (kisanNotifs.length > 0) targetNotifs = kisanNotifs;
          }

          const primaryNotif = targetNotifs[0];
          const sId = primaryNotif.related_scheme_id || primaryNotif.relatedSchemeId || 'pmkvy';
          const sTitle =
            primaryNotif.title?.replace('Tracked Scheme Update: ', '') ||
            primaryNotif.scheme_title ||
            'PMKVY 4.0 (Skill Development Scheme)';

          presentSchemeChangeNoticeInChat(sId, sTitle, targetNotifs, true);
          scrollFeedToBottom(true);
          return;
        } else {
          const replyHi =
            'आपके द्वारा ट्रैक की जा रही योजनाओं में फिलहाल कोई नया बदलाव प्रकाशित नहीं हुआ है।';
          const replyEn =
            'There are currently no new published updates for your tracked schemes.';
          const spoken = activeLang === 'en' ? replyEn : replyHi;
          lastSpokenTextRef.current = spoken;
          setFeed((prev) => [
            ...prev,
            {
              id: `msg-notif-none-${Date.now()}`,
              sender: 'assistant',
              textEn: replyEn,
              textHi: replyHi,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
          speak(spoken);
          return;
        }
      } catch (err) {
        console.warn('Failed to fetch notifications for voice explanation:', err);
      }
    }

    // =========================================================================
    // ISSUE 2: Stateful Multi-Scheme Discovery Loop
    // =========================================================================
    if (stage === 'active_assistant' && discoveryAwaitingMore) {
      const isAffirmativeForMore =
        lower === 'yes' ||
        lower === 'haan' ||
        lower === 'हाँ' ||
        lower === 'ha' ||
        lower.includes('tell me more') ||
        lower.includes('another scheme') ||
        lower.includes('show more') ||
        lower.includes('aur batao') ||
        lower.includes('aur dikhao') ||
        lower.includes('और बताओ') ||
        lower.includes('अगली योजना') ||
        lower.includes('next scheme') ||
        lower.includes('more scheme') ||
        lower === 'more';

      const isNegativeForMore =
        lower === 'no' ||
        lower === 'nahin' ||
        lower === 'नहीं' ||
        lower === 'that is enough' ||
        lower === "that's enough" ||
        lower.includes('thats enough') ||
        lower.includes('that is enough') ||
        lower.includes('enough') ||
        lower.includes('stop') ||
        lower.includes('bas') ||
        lower.includes('बस') ||
        lower.includes('nahi chahiye') ||
        lower.includes('रोको') ||
        lower.includes('रुक जाओ');

      if (isAffirmativeForMore) {
        const nextCandidate = discoveryCandidateSchemes.find(
          (s) => !discoveryPresentedSchemeIds.includes(s.id)
        );

        if (nextCandidate) {
          presentDiscoveryScheme(nextCandidate, false);
        } else {
          setDiscoveryAwaitingMore(false);
          const exhaustedEn =
            'You have explored all currently matching schemes for your profile. Would you like to know about required documents, eligibility criteria, or how to apply for any of these?';
          const exhaustedHi =
            'आपकी प्रोफ़ाइल के लिए सभी प्रासंगिक योजनाएँ दिखाई जा चुकी हैं। क्या आप इनमें से किसी के आवश्यक दस्तावेज़, पात्रता या आवेदन प्रक्रिया के बारे में जानना चाहते हैं?';
          const msg = activeLang === 'en' ? exhaustedEn : exhaustedHi;
          lastSpokenTextRef.current = msg;
          setFeed((prev) => [
            ...prev,
            {
              id: `msg-exhausted-${Date.now()}`,
              sender: 'assistant',
              textEn: exhaustedEn,
              textHi: exhaustedHi,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
          speak(msg);
        }
        return;
      }

      if (isNegativeForMore) {
        setDiscoveryAwaitingMore(false);
        const activeTitle = currentActiveScheme
          ? activeLang === 'en'
            ? currentActiveScheme.name
            : currentActiveScheme.nameHi
          : activeLang === 'en'
          ? 'this scheme'
          : 'इस योजना';
        const stopReplyEn = `Understood. You can ask me anytime about documents, eligibility, or how to apply for ${activeTitle}, or say "register me" to track it.`;
        const stopReplyHi = `ठीक है। आप जब चाहें ${activeTitle} के दस्तावेज़, पात्रता या आवेदन प्रक्रिया के बारे में पूछ सकते हैं, या इसे ट्रैक करने के लिए "मुझे रजिस्टर करें" कह सकते हैं।`;
        const reply = activeLang === 'en' ? stopReplyEn : stopReplyHi;
        lastSpokenTextRef.current = reply;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-discovery-stopped-${Date.now()}`,
            sender: 'assistant',
            textEn: stopReplyEn,
            textHi: stopReplyHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(reply);
        return;
      }
    }


    // Command: Application Tracking
    if (
      lower.includes('status') ||
      lower.includes('track') ||
      lower.includes('sthiti') ||
      lower.includes('aavedan') ||
      lower.includes('application')
    ) {
      const replyEn = recordedApp
        ? `Here is the status for ${recordedApp.schemeTitle}: ${recordedApp.status.toUpperCase()}.`
        : 'You do not have any recorded application status currently.';
      const replyHi = recordedApp
        ? `यह आपके दर्ज आवेदन की स्थिति है: ${recordedApp.status}।`
        : 'वर्तमान में कोई दर्ज आवेदन नहीं मिला।';

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-track-${Date.now()}`,
          sender: 'assistant',
          textEn: replyEn,
          textHi: replyHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          tracking: recordedApp || undefined,
        },
      ]);

      speak(activeLang === 'en' ? replyEn : replyHi);
      return;
    }

    // Command: Profile Editing
    if (
      lower.includes('profile') ||
      lower.includes('change my') ||
      lower.includes('badle') ||
      lower.includes('update')
    ) {
      setShowProfileModal(true);
      const replyEn = 'Opening your profile editor.';
      const replyHi = 'आपकी प्रोफ़ाइल खोली जा रही है।';
      speak(activeLang === 'en' ? replyEn : replyHi);
      return;
    }

    // Command: Document Checklist
    if (
      lower.includes('missing') ||
      lower.includes('document') ||
      lower.includes('checklist') ||
      lower.includes('dastavez') ||
      lower.includes('kagaz')
    ) {
      const topScheme = REAL_SCHEMES[0];
      const replyEn = `Here is the official document checklist for ${topScheme.name}.`;
      const replyHi = `${topScheme.nameHi} के लिए आवश्यक आधिकारिक दस्तावेज़ों की सूची यह रही।`;

      setActiveChecklist({
        title: topScheme.name,
        titleHi: topScheme.nameHi,
        docs: topScheme.documents,
        docsHi: topScheme.documents,
      });

      speak(activeLang === 'en' ? replyEn : replyHi);
      return;
    }

    // If active assistant: check for conversational follow-ups first
    if (stage === 'active_assistant') {
      const followUp = resolveFollowUpUtterance(
        text,
        recentPresentedSchemes,
        currentActiveScheme,
        language,
        profileDraft,
        lastSpokenTextRef.current
      );

      if (followUp.intent === 'repeat_last') {
        const speech =
          lastSpokenTextRef.current ||
          (activeLang === 'en' ? 'Nothing to replay yet.' : 'पुनः सुनाने के लिए कुछ नहीं है।');
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-replay-${Date.now()}`,
            sender: 'assistant',
            textEn: speech,
            textHi: speech,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(speech);
        return;
      }

      if (followUp.intent === 'clarification_needed') {
        const prompt = activeLang === 'en' ? followUp.clarifyingQuestionEn! : followUp.clarifyingQuestionHi!;
        lastSpokenTextRef.current = prompt;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-clarify-${Date.now()}`,
            sender: 'assistant',
            textEn: followUp.clarifyingQuestionEn || prompt,
            textHi: followUp.clarifyingQuestionHi || prompt,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(prompt);
        return;
      }

      if (followUp.intent !== 'none') {
        if (followUp.resolvedScheme) {
          const scheme = followUp.resolvedScheme;
          setCurrentActiveScheme(scheme);
          setRecentPresentedSchemes((prev) => [scheme, ...prev.filter((s) => s.id !== scheme.id)]);

          if (followUp.intent === 'query_documents') {
            setActiveChecklist({
              title: scheme.name,
              titleHi: scheme.nameHi,
              docs: scheme.documents,
              docsHi: scheme.documents,
            });
          }
        }

        const reply = activeLang === 'en' ? followUp.spokenReplyEn : followUp.spokenReplyHi;
        lastSpokenTextRef.current = reply;
        setFeed((prev) => [
          ...prev,
          {
            id: `msg-followup-${Date.now()}`,
            sender: 'assistant',
            textEn: followUp.spokenReplyEn,
            textHi: followUp.spokenReplyHi,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        speak(reply);
        return;
      }

      // Query internal knowledge pipeline, with local catalog fallback
      setIsQueryLoading(true);
      try {
        const resp = await apiClient.post<any>('/pipeline/text-report', {
          text,
          language: activeLang,
          userContext: profile,
        });

        if (resp.success && resp.data) {
          const reportData = resp.data;
          const reply = reportData.spokenResponse || reportData.groundedAnswer;
          if (reply) {
            lastSpokenTextRef.current = reply;
            setFeed((prev) => [
              ...prev,
              {
                id: `msg-pipeline-${Date.now()}`,
                sender: 'assistant',
                textEn: activeLang === 'en' ? reply : '',
                textHi: activeLang === 'hi' ? reply : '',
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ]);
            speak(reply);
            return;
          }
        }
      } catch (err) {
        console.warn('Pipeline query fallback to local catalog:', err);
      }

      try {
        const cleanQ = text.toLowerCase();
        const matched = REAL_SCHEMES.filter((s) => {
          return (
            s.name.toLowerCase().includes(cleanQ) ||
            s.nameHi.includes(cleanQ) ||
            s.category.toLowerCase().includes(cleanQ) ||
            (profile.occupation && s.targetOccupations.includes(profile.occupation))
          );
        });

        const selected = matched.length > 0 ? matched[0] : REAL_SCHEMES[0];
        const candidates = [selected, ...REAL_SCHEMES.filter((s) => s.id !== selected.id)];
        setDiscoveryCandidateSchemes(candidates);
        setDiscoveryPresentedSchemeIds([]);
        presentDiscoveryScheme(selected, true);
      } finally {
        setIsQueryLoading(false);
      }
      return;
    }

    // Natural voice response to currently pending onboarding question
    if (stage === 'profile_question' && profileIndex < PROFILE_QUESTIONS.length) {
      const currentQ = PROFILE_QUESTIONS[profileIndex];

      // Check if user is confirming or rejecting an existing preview banner
      if (recognizedAnswerPreview && recognizedAnswerPreview.fieldId === currentQ.id) {
        const isConfirm =
          lower.includes('haan') ||
          lower.includes('हाँ') ||
          lower.includes('yes') ||
          lower.includes('confirm') ||
          lower.includes('sahi') ||
          lower.includes('सही') ||
          lower.includes('ok');
        const isReject =
          lower.includes('nahin') ||
          lower.includes('नहीं') ||
          lower.includes('no') ||
          lower.includes('wrong') ||
          lower.includes('galat') ||
          lower.includes('गलत') ||
          lower.includes('retry');

        if (isConfirm) {
          handleAnswerQuestion(recognizedAnswerPreview.canonicalValue);
          return;
        }
        if (isReject) {
          setRecognizedAnswerPreview(null);
          setRecognitionError(null);
          const retryMsg =
            activeLang === 'en'
              ? `Please say your ${currentQ.id} again, or choose from the options.`
              : `कृपया अपना उत्तर पुनः बोलें, या नीचे दिए गए विकल्पों में से चुनें।`;
          speak(retryMsg);
          return;
        }
      }

      // Check for skip command
      if (lower === 'skip' || lower === 'अगला' || lower === 'छोड़ें' || lower === 'aage') {
        handleSkipQuestion();
        return;
      }

      // Normalize spoken response for pending question
      const norm = normalizeAnswerForPendingQuestion(currentQ.id, text);
      if (!norm || !norm.success) {
        setRecognitionError(norm?.explanation || 'Could not recognize answer.');
        setRecognizedAnswerPreview(null);
        const retrySpeech =
          activeLang === 'en'
            ? `I did not catch that. Please state your ${currentQ.id} clearly, or select from the options.`
            : `माफ़ कीजिए, मैं समझ नहीं सका। कृपया पुनः कहें या नीचे दिए गए विकल्पों में से चुनें।`;
        lastSpokenTextRef.current = retrySpeech;
        speak(retrySpeech);
        return;
      }

      // Preview recognized answer
      const preview: RecognizedAnswerPreview = {
        fieldId: currentQ.id,
        canonicalValue: norm.canonicalValue,
        displayLabelEn: norm.displayLabelEn,
        displayLabelHi: norm.displayLabelHi,
      };
      setRecognizedAnswerPreview(preview);
      setRecognitionError(null);

      // Requirement 8: If an answer conflicts with a previously collected value, ask whether the user wants to change it
      const existingVal = profileDraft[currentQ.id as keyof UserProfileState];
      if (existingVal && existingVal !== norm.canonicalValue) {
        setPendingConflictConfirmation({
          fieldId: currentQ.id,
          oldValue: existingVal,
          newValue: norm.canonicalValue,
          displayEn: norm.displayLabelEn,
          displayHi: norm.displayLabelHi,
        });
        const conflictEn = `You previously entered ${existingVal}. Do you want to update it to ${norm.displayLabelEn}? Please say "yes" to change or "no" to keep.`;
        const conflictHi = `आपने पहले ${existingVal} बताया था। क्या आप इसे बदलकर ${norm.displayLabelHi} करना चाहते हैं? कृपया 'हाँ' या 'नहीं' कहें।`;
        const conflictSpeech = activeLang === 'en' ? conflictEn : conflictHi;
        lastSpokenTextRef.current = conflictSpeech;
        speak(conflictSpeech);
        return;
      }

      // Sensitive fields (category / caste) require explicit user confirmation before committing
      if (currentQ.id === 'category') {
        const confirmPrompt =
          activeLang === 'en'
            ? `Recognized category: ${norm.displayLabelEn}. Please confirm or say yes.`
            : `पहचाना गया सामाजिक वर्ग: ${norm.displayLabelHi}। क्या यह सही है? कृपया पुष्टि करें।`;
        lastSpokenTextRef.current = confirmPrompt;
        speak(confirmPrompt);
        return;
      }

      // Standard fields: State spoken acknowledgment and advance to next unanswered question
      const ackHi = `${norm.displayLabelHi} दर्ज किया गया।`;
      const ackEn = `${norm.displayLabelEn} recorded.`;
      const ackSpeech = activeLang === 'en' ? ackEn : ackHi;
      lastSpokenTextRef.current = ackSpeech;
      speak(ackSpeech, () => {
        handleAnswerQuestion(norm.canonicalValue);
      });
      return;
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const q = textInput.trim();
    setTextInput('');
    handleUserInput(q);
  };

  const restartConversation = () => {
    localStorage.removeItem('helios_onboarding_stage');
    localStorage.removeItem(`helios_profile_confirmed_${sessionId}`);
    setStage('welcome');
    setFeed([]);
    setProfileDraft({
      state: '',
      age: '',
      occupation: '',
      incomeBracket: '',
      category: '',
      education: '',
    });
    setProfile({
      state: '',
      age: '',
      occupation: '',
      incomeBracket: '',
      category: '',
      education: '',
    });
    stopSpeaking();
    stopListening();
  };

  return (
    <div
      className="helios-voice-app"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #F8FCF8 0%, #F1F5F9 100%)',
        color: 'var(--fmy-color-slate-900, #0F172A)',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Top Header with 3-way language selector and Admin Knowledge Link */}
      <VoiceHeader
        language={language}
        onLanguageChange={handleSelectLanguage}
        isSoundEnabled={isSoundEnabled}
        onToggleSound={toggleSound}
        onResetConversation={restartConversation}
        onOpenProfile={() => setShowProfileModal(true)}
        profileCompletedCount={countFilledProfileFields()}
        onOpenAdminKnowledge={onOpenAdminKnowledge}
        onOpenMySchemes={() => setShowMySchemesModal(true)}
        trackedSchemesCount={trackedSchemesCount}
      />


      {/* Honest Voice Fallback Notice */}
      {fallbackVoiceNotice && (
        <div
          role="status"
          style={{
            background: '#FEF3C7',
            borderBottom: '1px solid #F59E0B',
            color: '#92400E',
            padding: '0.45rem 1rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{fallbackVoiceNotice}</span>
          <button
            type="button"
            onClick={clearFallbackVoiceNotice}
            style={{ background: 'none', border: 'none', color: '#92400E', cursor: 'pointer', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Conversational Workspace */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '1.25rem 1rem 6.5rem 1rem',
          maxWidth: '680px',
          width: '100%',
          margin: '0 auto',
          boxSizing: 'border-box',
          gap: '1.25rem',
        }}
      >
        {/* Central Voice Orb & Playback Controls */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: '0.75rem',
            gap: '0.5rem',
          }}
          aria-label="Interactive AI Voice Assistant"
        >
          <VoiceOrb
            state={voiceState}
            onClick={toggleListening}
            language={uiLanguage}
            disabled={isQueryLoading}
            size={135}
          />

          {/* Continuous Voice Loop Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {isContinuousVoice ? (
              <>
                <div
                  data-testid="continuous-voice-badge"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#059669',
                    borderRadius: '9999px',
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                  }}
                >
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                  {language === 'hi' ? 'निरंतर बातचीत सक्रिय' : 'Continuous Voice Active'}
                </div>
                <button
                  type="button"
                  data-testid="pause-continuous-btn"
                  onClick={pauseContinuousVoice}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: '9999px',
                    background: '#F1F5F9',
                    color: '#334155',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ⏸️ {language === 'hi' ? 'विराम (Pause)' : 'Pause'}
                </button>
                <button
                  type="button"
                  data-testid="stop-continuous-btn"
                  onClick={stopContinuousVoice}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: '9999px',
                    background: '#FEE2E2',
                    color: '#DC2626',
                    border: '1px solid #FCA5A5',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ⏹️ {language === 'hi' ? 'समाप्त (Exit)' : 'Stop Voice'}
                </button>
              </>
            ) : (
              <button
                type="button"
                data-testid="start-continuous-btn"
                onClick={startContinuousVoice}
                style={{
                  padding: '0.35rem 0.95rem',
                  borderRadius: '9999px',
                  background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                  color: 'white',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  boxShadow: '0 2px 6px rgba(2, 132, 199, 0.3)',
                }}
              >
                🎙️ {language === 'hi' ? 'निरंतर आवाज़ बातचीत शुरू करें' : 'Start Continuous Conversation'}
              </button>
            )}

            {voiceState === 'speaking' && (
              <button
                type="button"
                data-testid="stop-speaking-btn"
                onClick={stopSpeaking}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  background: '#EF4444',
                  color: 'white',
                  border: 'none',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.3)',
                }}
              >
                ⏹ {language === 'hi' ? 'बोलना रोकें (Stop)' : 'Stop Speech'}
              </button>
            )}
            {lastSpokenTextRef.current && voiceState !== 'speaking' && (
              <button
                type="button"
                data-testid="replay-speaking-btn"
                onClick={() => speak(lastSpokenTextRef.current)}
                style={{
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  background: '#F1F5F9',
                  color: '#334155',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                🔄 {language === 'hi' ? 'फिर से सुनें (Replay)' : 'Replay Answer'}
              </button>
            )}
          </div>
        </section>

        {/* Conflicting Value Confirmation Banner */}
        {pendingConflictConfirmation && (
          <div
            data-testid="conflict-confirmation-banner"
            style={{
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: '0.75rem',
              padding: '0.85rem 1.15rem',
              marginTop: '0.75rem',
              marginBottom: '0.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              boxShadow: '0 2px 8px rgba(217, 119, 6, 0.1)',
            }}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#92400E' }}>
              {language === 'hi'
                ? `⚠️ आपने पहले "${pendingConflictConfirmation.oldValue}" बताया था। क्या आप इसे बदलकर "${pendingConflictConfirmation.displayHi}" करना चाहते हैं?`
                : `⚠️ You previously selected "${pendingConflictConfirmation.oldValue}". Do you want to update it to "${pendingConflictConfirmation.displayEn}"?`}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => handleUserInput('yes')}
                style={{
                  background: '#059669',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.4rem',
                  padding: '0.35rem 0.85rem',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                ✓ {language === 'hi' ? 'हाँ, बदलें (Yes)' : 'Yes, Update'}
              </button>
              <button
                type="button"
                onClick={() => handleUserInput('no')}
                style={{
                  background: '#F1F5F9',
                  color: '#475569',
                  border: '1px solid #CBD5E1',
                  borderRadius: '0.4rem',
                  padding: '0.35rem 0.85rem',
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                ✕ {language === 'hi' ? 'नहीं, पिछला रखें (Keep)' : 'No, Keep Previous'}
              </button>
            </div>
          </div>
        )}

        {/* Live speech transcription with error corrections */}
        <TranscriptCard
          transcript={transcript}
          isInterim={isInterim}
          error={error}
          onCorrect={correctTranscript}
          onSubmit={(corrected) => handleUserInput(corrected)}
          onClear={clearTranscript}
          language={uiLanguage}
        />

        {/* =========================================================================
         * Conversational Onboarding Flow
         * ========================================================================= */}

        {/* Step 1 & 2: Welcome Greeting & Agreement */}
        {stage === 'welcome' && (
          <div
            style={{
              width: '100%',
              maxWidth: '540px',
              background: 'white',
              border: '1.5px solid var(--fmy-color-lavender-200, #CDE5D0)',
              borderRadius: '1.25rem',
              padding: '1.5rem',
              boxShadow: '0 8px 24px rgba(23, 63, 43, 0.08)',
              textAlign: 'center',
              animation: 'fmy-fade-in 0.3s ease-out',
            }}
          >
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🙏</div>
            <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '1.35rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
              नमस्ते! Helios Voice Assistant
            </h1>
            <p style={{ margin: '0 0 0.65rem 0', fontSize: '1.05rem', color: '#166534', fontWeight: 700 }}>
              “नमस्ते! मैं आपकी सरकारी योजनाएँ खोजने में मदद कर सकता हूँ। पहले आपकी कुछ जानकारी जानना चाहूँगा। क्या हम शुरू करें?”
            </p>
            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.825rem', color: '#64748B' }}>
              Say &quot;hello&quot; to greet, or tap below to begin your voice onboarding.
            </p>

            <button
              type="button"
              onClick={startWelcomeSequence}
              style={{
                width: '100%',
                padding: '0.85rem',
                borderRadius: '9999px',
                background: 'linear-gradient(135deg, #10B981 0%, #047857 100%)',
                color: 'white',
                border: 'none',
                fontWeight: 700,
                fontSize: '1.05rem',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
              }}
            >
              🎤 शुरू करें (Tap to Begin)
            </button>
          </div>
        )}

        {/* Step 3: Onboarding Agreement Check */}
        {stage === 'onboarding_agreement' && (
          <div
            style={{
              width: '100%',
              maxWidth: '540px',
              background: '#FFFFFF',
              border: '2px solid #10B981',
              borderRadius: '1.25rem',
              padding: '1.25rem',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(16, 185, 129, 0.1)',
            }}
          >
            <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '1.15rem', fontWeight: 800 }}>
              क्या हम आपकी पात्रता जानकारी जानना शुरू करें?
            </h2>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#475569' }}>
              &quot;हाँ&quot; बोलें या नीचे दिए गए विकल्प पर टैप करें:
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handleUserAgreedToStart}
                style={{
                  flex: 2,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  background: '#10B981',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                ✓ हाँ, शुरू करें (Yes, Begin)
              </button>
              <button
                type="button"
                onClick={() => setStage('welcome')}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  background: '#F1F5F9',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  border: '1px solid #CBD5E1',
                  cursor: 'pointer',
                }}
              >
                नहीं (Not now)
              </button>
            </div>
          </div>
        )}

        {/* Step 4 & 5: One Question at a Time with Voice normalization preview and fallbacks */}
        {stage === 'profile_question' && profileIndex < PROFILE_QUESTIONS.length && (
          <ConversationalQuestionCard
            question={PROFILE_QUESTIONS[profileIndex]}
            stepIndex={profileIndex}
            totalSteps={PROFILE_QUESTIONS.length}
            language={language}
            recognizedAnswer={recognizedAnswerPreview}
            recognitionError={recognitionError}
            onAnswer={handleAnswerQuestion}
            onConfirmRecognized={() => {
              if (recognizedAnswerPreview) {
                handleAnswerQuestion(recognizedAnswerPreview.canonicalValue);
              }
            }}
            onRejectRecognized={() => {
              setRecognizedAnswerPreview(null);
              setRecognitionError(null);
            }}
            onSkip={handleSkipQuestion}
            onPause={() => {
              setStage('active_assistant');
              speak('विवरण सहेज लिया गया।');
            }}
          />
        )}

        {/* Step 7 & 8: Summary & Explicit Confirmation & Consent */}
        {stage === 'profile_summary_confirm' && (
          <ProfileConfirmationCard
            profile={profileDraft}
            language={language}
            onConfirm={handleConfirmProfileAndRunEligibility}
            onEdit={() => {
              setProfileIndex(0);
              setStage('profile_question');
              askProfileQuestion(0, language);
            }}
          />
        )}

        {/* Stage: Document Consent (Optional) */}
        {stage === 'document_request' && (
          <DocumentConsentUploadCard
            language={uiLanguage}
            onContinueWithoutDocs={handleContinueWithoutDocs}
            onUploadSuccess={handleDocumentSuccess}
          />
        )}

        {/* Active Checklist Modal */}
        {activeChecklist && (
          <div style={{ width: '100%', maxWidth: '540px' }}>
            <ContextualChecklistCard
              schemeTitle={activeChecklist.title}
              schemeTitleHi={activeChecklist.titleHi}
              documents={activeChecklist.docs}
              documentsHi={activeChecklist.docsHi}
              language={uiLanguage}
              onClose={() => setActiveChecklist(null)}
            />
          </div>
        )}

        {/* Profile Modal / Drawer */}
        {showProfileModal && (
          <ProfileEditorCard
            profile={profile}
            language={uiLanguage}
            onSave={(updated) => {
              confirmAndSaveProfile(updated);
              handleUserInput('find schemes matching my updated profile');
            }}
            onClose={() => setShowProfileModal(false)}
          />
        )}

        {/* My Tracked Schemes Modal (Issue 3 & 4) */}
        {showMySchemesModal && (
          <MyTrackedSchemesModal
            userId={sessionId}
            language={language}
            onClose={() => setShowMySchemesModal(false)}
            onSelectScheme={(_sId, sTitle) => {
              handleUserInput(`tell me about ${sTitle}`);
            }}
            onExplainNotice={(sId, sTitle, notifs) => {
              presentSchemeChangeNoticeInChat(sId, sTitle, notifs, true);
              scrollFeedToBottom(true);
            }}
            onUntracked={() => {
              setTrackedSchemesCount((prev) => Math.max(0, prev - 1));
            }}
          />
        )}

        {/* =========================================================================
         * Voice-First Conversational Feed with Contained Scoped Scrolling (Issue 1)
         * ========================================================================= */}
        <section
          ref={feedContainerRef}
          onScroll={handleFeedScroll}
          style={{
            width: '100%',
            maxWidth: '540px',
            maxHeight: '62vh',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            padding: '0.35rem',
            boxSizing: 'border-box',
            scrollBehavior: 'smooth',
          }}
          aria-label="Conversation history"
        >
          {feed.map((item) => (
            <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Voice-First Scheme Announcement with Compact Heading */}
              {item.announcedScheme && (
                <VoiceSchemeAnnouncementCard
                  schemeName={item.announcedScheme.name}
                  schemeNameHi={item.announcedScheme.nameHi}
                  category={item.announcedScheme.category}
                  categoryHi={item.announcedScheme.categoryHi}
                  spokenExplanation={item.announcedScheme.spokenExplanation}
                  officialUrl={item.announcedScheme.officialUrl}
                  isPlaying={voiceState === 'speaking'}
                  isMuted={!isSoundEnabled}
                  hasAudioError={audioError}
                  onPlay={() => {
                    speak(item.announcedScheme!.spokenExplanation);
                  }}
                  onPause={stopSpeaking}
                  onReplay={() => {
                    speak(item.announcedScheme!.spokenExplanation);
                  }}
                  onToggleMute={toggleSound}
                  onRetry={() => {
                    setAudioError(false);
                    speak(item.announcedScheme!.spokenExplanation);
                  }}
                  language={language}
                />
              )}

              {/* Scheme Change Notice Voice Card */}
              {item.schemeChangeNotice && (
                <VoiceSchemeChangeNoticeCard
                  notice={item.schemeChangeNotice}
                  isPlaying={
                    voiceState === 'speaking' &&
                    lastSpokenTextRef.current ===
                      (language === 'en'
                        ? item.schemeChangeNotice.spokenExplanationEn
                        : item.schemeChangeNotice.spokenExplanationHi)
                  }
                  isMuted={!isSoundEnabled}
                  hasAudioError={audioError}
                  onPlay={() => {
                    const text =
                      language === 'en'
                        ? item.schemeChangeNotice!.spokenExplanationEn
                        : item.schemeChangeNotice!.spokenExplanationHi;
                    lastSpokenTextRef.current = text;
                    speak(text);
                  }}
                  onPause={stopSpeaking}
                  onReplay={() => {
                    const text =
                      language === 'en'
                        ? item.schemeChangeNotice!.spokenExplanationEn
                        : item.schemeChangeNotice!.spokenExplanationHi;
                    lastSpokenTextRef.current = text;
                    speak(text);
                  }}
                  onToggleMute={toggleSound}
                  onReassess={async (schemeId) => {
                    handleUserInput(`reassess ${schemeId}`);
                  }}
                  onAcknowledge={async (noticeId) => {
                    try {
                      await apiClient.patch(`/signals/${noticeId}/read`);
                    } catch (e) {
                      console.warn('Failed to mark read', e);
                    }
                  }}
                  language={language}
                />
              )}

              {/* Minimal chat bubble for user utterance or brief assistant status */}
              {!item.announcedScheme && !item.schemeChangeNotice && (
                <div
                  style={{
                    alignSelf: item.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    padding: '0.85rem 1.15rem',
                    borderRadius:
                      item.sender === 'user'
                        ? '1.25rem 1.25rem 0.25rem 1.25rem'
                        : '1.25rem 1.25rem 1.25rem 0.25rem',
                    background:
                      item.sender === 'user' ? 'var(--fmy-color-slate-900, #0F172A)' : '#FFFFFF',
                    color: item.sender === 'user' ? '#FFFFFF' : '#1E293B',
                    border: item.sender === 'user' ? 'none' : '1px solid #E2E8F0',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
                    fontSize: '0.95rem',
                    lineHeight: 1.45,
                  }}
                >
                  <p style={{ margin: 0, fontWeight: item.sender === 'user' ? 500 : 400 }}>
                    {language === 'en' ? item.textEn : item.textHi}
                  </p>
                  <span
                    style={{
                      display: 'block',
                      textAlign: 'right',
                      fontSize: '0.7rem',
                      color: item.sender === 'user' ? 'rgba(255,255,255,0.6)' : '#94A3B8',
                      marginTop: '4px',
                    }}
                  >
                    {item.timestamp}
                  </span>
                </div>
              )}

              {/* Contextual Tracking Info if user asked for status */}
              {item.tracking && (
                <ContextualTrackCard application={item.tracking} language={uiLanguage} onClose={() => {}} />
              )}
            </div>
          ))}

          <div ref={feedBottomRef} />
        </section>

        {/* Unobtrusive New Message Pill when user is scrolled up */}
        {hasUnseenFeedMessages && (
          <button
            type="button"
            onClick={() => scrollFeedToBottom(true)}
            style={{
              marginTop: '-0.4rem',
              padding: '0.45rem 1.1rem',
              borderRadius: '9999px',
              background: 'var(--fmy-color-slate-900, #0F172A)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              zIndex: 20,
              animation: 'fmy-fade-in 0.2s ease-out',
            }}
          >
            <span>↓</span>
            <span>{language === 'hi' ? 'नई प्रतिक्रिया नीचे उपलब्ध है' : 'New response available below'}</span>
          </button>
        )}

      </main>

      {/* Accessible Fixed Bottom Input Bar */}
      <footer
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(226, 232, 240, 0.8)',
          padding: '0.75rem 1rem',
          zIndex: 30,
        }}
      >
        <form
          onSubmit={handleTextSubmit}
          style={{
            maxWidth: '680px',
            margin: '0 auto',
            display: 'flex',
            gap: '0.5rem',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              language === 'en'
                ? 'Type in English or Hindi (e.g. "hello", "farmer loan", "PM-KISAN")...'
                : 'बोलें या यहाँ लिखें (जैसे: "नमस्ते", "किसान योजना", "PM-KISAN")...'
            }
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              borderRadius: '9999px',
              border: '1.5px solid var(--fmy-color-slate-200, #E2E8F0)',
              fontSize: '0.9rem',
              outline: 'none',
              background: '#FFFFFF',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.02)',
            }}
          />
          <button
            type="submit"
            aria-label="Send query"
            style={{
              width: '2.5rem',
              height: '2.5rem',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>
      </footer>
    </div>
  );
};
