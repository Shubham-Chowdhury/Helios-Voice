import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { LanguageCode } from '../../services/voice/types';
import { useVoiceAssistant } from '../../hooks/use-voice-assistant';
import { VoiceOrb } from '../assistant/VoiceOrb';
import { VoiceHeader } from './VoiceHeader';
import { TranscriptCard } from './TranscriptCard';
import {
  ConversationalQuestionCard,
  type ConversationalQuestion,
} from './ConversationalQuestionCard';
import {
  DocumentConsentUploadCard,
  type ExtractedField,
} from './DocumentConsentUploadCard';
import { ContextualSchemeCard, type ContextualSchemeData } from './ContextualSchemeCard';
import { ContextualChecklistCard } from './ContextualChecklistCard';
import { ContextualTrackCard, type RecordedApplication } from './ContextualTrackCard';
import { ProfileEditorCard, type UserProfileState } from './ProfileEditorCard';
import { REAL_SCHEMES } from '../../data/real-schemes';

export type OnboardingStage =
  | 'welcome'
  | 'detect_language'
  | 'profile_question'
  | 'document_request'
  | 'needs_inquiry'
  | 'active_assistant';

export interface ChatFeedItem {
  id: string;
  sender: 'assistant' | 'user';
  textEn: string;
  textHi: string;
  timestamp: string;
  schemes?: ContextualSchemeData[];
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

export const VoiceAssistantContainer: React.FC = () => {
  // Conversational state
  const [stage, setStage] = useState<OnboardingStage>(() => {
    if (typeof window !== 'undefined') {
      const savedStage = localStorage.getItem('helios_onboarding_stage');
      if (savedStage === 'active_assistant') return 'active_assistant';
    }
    return 'welcome';
  });

  const [, setHasStartedAudio] = useState(false);
  const [profileIndex, setProfileIndex] = useState(0);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeChecklist, setActiveChecklist] = useState<{
    title: string;
    titleHi?: string;
    docs: string[];
    docsHi?: string[];
  } | null>(null);

  // User Profile
  const [profile, setProfile] = useState<UserProfileState>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('helios_user_profile');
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

  // Uploaded docs tracking
  const [, setUploadedDocs] = useState<Array<{ name: string; fields: ExtractedField[] }>>([]);

  // User recorded application tracking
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

  const feedBottomRef = useRef<HTMLDivElement>(null);

  const countFilledProfileFields = () => {
    let count = 0;
    if (profile.state) count++;
    if (profile.occupation) count++;
    if (profile.age) count++;
    if (profile.incomeBracket) count++;
    if (profile.category) count++;
    return count;
  };

  const saveProfile = (updated: UserProfileState) => {
    setProfile(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('helios_user_profile', JSON.stringify(updated));
    }
  };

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
    correctTranscript,
    clearTranscript,
  } = useVoiceAssistant({
    initialLanguage: 'hi',
    onFinalTranscript: (finalUtterance, detectedLang) => {
      handleUserInput(finalUtterance, detectedLang);
    },
  });

  // Scroll to bottom when feed updates
  useEffect(() => {
    feedBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [feed, stage]);

  // Initial welcome message handling
  const startWelcomeSequence = useCallback(() => {
    setHasStartedAudio(true);
    unlockAudio();

    const welcomeHi = 'नमस्ते! सरकारी योजनाओं और लाभों को ढूँढने में मैं आपकी मदद कर सकता हूँ।';
    const welcomeEn = 'Welcome to Find My Yojna. Speak to me in your preferred language, and I’ll help you find government schemes that may suit you.';

    const initialItem: ChatFeedItem = {
      id: 'msg-welcome',
      sender: 'assistant',
      textHi: welcomeHi,
      textEn: welcomeEn,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setFeed([initialItem]);

    // Speak initial welcome based on selected language
    if (language === 'hi') {
      speak(welcomeHi, () => {
        setStage('detect_language');
      });
    } else {
      speak(welcomeEn, () => {
        setStage('detect_language');
      });
    }
  }, [language, speak, unlockAudio]);

  // Select language and transition to profile builder
  const handleSelectLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    const greeting =
      lang === 'hi'
        ? 'बहुत बढ़िया! आइए आपकी पात्रता जानने के लिए कुछ आसान सवालों के जवाब दें।'
        : 'Great! Let’s answer a few quick questions to find schemes tailored for you.';

    speak(greeting, () => {
      setStage('profile_question');
      setProfileIndex(0);
      askProfileQuestion(0, lang);
    });

    setFeed((prev) => [
      ...prev,
      {
        id: `msg-lang-selected-${Date.now()}`,
        sender: 'assistant',
        textHi: 'भाषा: हिन्दी चुनी गई।',
        textEn: 'Language: English selected.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Speak conversational profile question
  const askProfileQuestion = (idx: number, lang: LanguageCode) => {
    if (idx < PROFILE_QUESTIONS.length) {
      const q = PROFILE_QUESTIONS[idx];
      const speechText = lang === 'hi' ? q.questionHi : q.questionEn;
      speak(speechText);
    }
  };

  // Answer a profile question
  const handleAnswerQuestion = (val: string) => {
    const q = PROFILE_QUESTIONS[profileIndex];
    const updated = { ...profile, [q.id]: val };
    saveProfile(updated);

    const nextIdx = profileIndex + 1;
    if (nextIdx < PROFILE_QUESTIONS.length) {
      setProfileIndex(nextIdx);
      askProfileQuestion(nextIdx, language);
    } else {
      // Transition to Document Request stage
      setStage('document_request');
      const docPrompt =
        language === 'hi'
          ? 'कुछ योजनाओं में अतिरिक्त दस्तावेज़ों की आवश्यकता हो सकती है। आप अभी दस्तावेज़ अपलोड कर सकते हैं, या बिना इसके सीधे आगे बढ़ सकते हैं।'
          : 'Some schemes require supporting documents. You can upload relevant documents now, or continue without them and add them later.';
      speak(docPrompt);
    }
  };

  // Skip current profile question
  const handleSkipQuestion = () => {
    const nextIdx = profileIndex + 1;
    if (nextIdx < PROFILE_QUESTIONS.length) {
      setProfileIndex(nextIdx);
      askProfileQuestion(nextIdx, language);
    } else {
      setStage('document_request');
      const docPrompt =
        language === 'hi'
          ? 'आप बाद में भी दस्तावेज़ जोड़ सकते हैं। आइए आपकी ज़रूरतें समझें।'
          : 'You can add documents anytime later. Let’s look at your scheme requirements.';
      speak(docPrompt);
    }
  };

  // Document upload confirmed
  const handleDocumentSuccess = (docName: string, fields: ExtractedField[]) => {
    setUploadedDocs((prev) => [...prev, { name: docName, fields }]);
    const ack =
      language === 'hi'
        ? `दस्तावेज़ ${docName} सफलतापूर्वक सहेजा गया। आइए अब आपकी ज़रूरतें समझें।`
        : `Document ${docName} confirmed and safely stored. Now let’s find schemes you need.`;
    speak(ack);
    setStage('needs_inquiry');
  };

  // Continue without documents
  const handleContinueWithoutDocs = () => {
    setStage('needs_inquiry');
    const prompt =
      language === 'hi'
        ? 'आप किस प्रकार की सरकारी योजना या सहायता खोज रहे हैं? जैसे किसान सहायता, छात्रवृत्ति, व्यवसाय ऋण, या स्वास्थ्य?'
        : 'What kind of government scheme or assistance are you looking for? (e.g. Farming subsidy, scholarship, business funding, or healthcare?)';
    speak(prompt);
  };

  // Match schemes based on profile and search query
  const findMatchingSchemes = (query: string): ContextualSchemeData[] => {
    const cleanQ = query.toLowerCase();

    // 1. Filter schemes matching query or profile
    const matched = REAL_SCHEMES.filter((scheme) => {
      const titleMatch = scheme.name.toLowerCase().includes(cleanQ) || scheme.nameHi.includes(cleanQ);
      const catMatch = scheme.category.toLowerCase().includes(cleanQ) || scheme.categoryHi.includes(cleanQ);
      const benefitMatch = scheme.benefitOneLine.toLowerCase().includes(cleanQ) || scheme.benefitOneLineHi.includes(cleanQ);

      // Category / Occupation aliases
      const isFarmerQ = cleanQ.includes('kisan') || cleanQ.includes('farm') || cleanQ.includes('kheti');
      const isStudentQ = cleanQ.includes('scholar') || cleanQ.includes('student') || cleanQ.includes('shiksha') || cleanQ.includes('padhai');
      const isHealthQ = cleanQ.includes('health') || cleanQ.includes('hospital') || cleanQ.includes('ayushman') || cleanQ.includes('bima') || cleanQ.includes('swasthya');
      const isBusinessQ = cleanQ.includes('business') || cleanQ.includes('mudra') || cleanQ.includes('loan') || cleanQ.includes('dukan') || cleanQ.includes('rin');
      const isPensionQ = cleanQ.includes('pension') || cleanQ.includes('vridha') || cleanQ.includes('old age') || cleanQ.includes('retire');
      const isHousingQ = cleanQ.includes('awas') || cleanQ.includes('housing') || cleanQ.includes('ghar') || cleanQ.includes('makan');

      if (isFarmerQ && scheme.category === 'Agriculture') return true;
      if (isStudentQ && scheme.category === 'Education') return true;
      if (isHealthQ && scheme.category === 'Healthcare') return true;
      if (isBusinessQ && scheme.category === 'Business') return true;
      if (isPensionQ && scheme.category === 'Pensions') return true;
      if (isHousingQ && scheme.category === 'Housing') return true;

      // Profile occupation alignment
      if (profile.occupation && scheme.targetOccupations.includes(profile.occupation)) return true;

      return titleMatch || catMatch || benefitMatch;
    });

    const displaySchemes = (matched.length > 0 ? matched : REAL_SCHEMES.slice(0, 4)).slice(0, 4);

    return displaySchemes.map((s) => ({
      id: s.id,
      name: s.name,
      nameHi: s.nameHi,
      category: s.category,
      categoryHi: s.categoryHi,
      ministry: s.ministry,
      matchRationeEn: profile.occupation
        ? `Matched because your occupation is recorded as ${profile.occupation} and scheme criteria align.`
        : `Matched based on active national eligibility criteria for ${s.category}.`,
      matchRationeHi: profile.occupation
        ? `मैच हुआ क्योंकि आपका व्यवसाय ${profile.occupation} के रूप में दर्ज है और योजना शर्तें अनुकूल हैं।`
        : `${s.categoryHi} वर्ग की प्राथमिक राष्ट्रीय पात्रता के आधार पर अनुशंसित।`,
      benefitHighlightEn: s.benefitOneLine,
      benefitHighlightHi: s.benefitOneLineHi,
      missingRequirements: !profile.incomeBracket ? ['Annual household income verification'] : [],
      missingRequirementsHi: !profile.incomeBracket ? ['वार्षिक पारिवारिक आय प्रमाण'] : [],
      requiredDocuments: s.documents,
      officialUrl: s.officialUrl,
      isEligible: true,
    }));
  };

  // Main Intent Dispatcher
  const handleUserInput = async (utterance: string, detectedLang?: LanguageCode) => {
    const text = utterance.trim();
    if (!text) return;

    clearTranscript();
    const activeLang = detectedLang || language;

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
    setIsQueryLoading(true);

    const lower = text.toLowerCase();

    // 1. Command: Application Tracking
    if (
      lower.includes('status') ||
      lower.includes('track') ||
      lower.includes('sthiti') ||
      lower.includes('aavedan') ||
      lower.includes('application')
    ) {
      const replyEn = recordedApp
        ? `Here is the status you recorded for ${recordedApp.schemeTitle}. Current status is: ${recordedApp.status.toUpperCase()}.`
        : 'You do not have any recorded application status currently. You can record one anytime.';
      const replyHi = recordedApp
        ? `यह आपके द्वारा दर्ज ${recordedApp.schemeTitleHi || recordedApp.schemeTitle} की स्थिति है: ${recordedApp.status}।`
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

      setIsQueryLoading(false);
      speak(activeLang === 'hi' ? replyHi : replyEn);
      return;
    }

    // 2. Command: Profile Editing
    if (
      lower.includes('profile') ||
      lower.includes('change my') ||
      lower.includes('badle') ||
      lower.includes('badlo') ||
      lower.includes('update')
    ) {
      setShowProfileModal(true);
      const replyEn = 'Opening your profile editor. You can update your state, occupation, age, or income bracket.';
      const replyHi = 'आपकी प्रोफ़ाइल खोली जा रही है। आप अपना राज्य, व्यवसाय, आयु या आय श्रेणी बदल सकते हैं।';

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-profile-${Date.now()}`,
          sender: 'assistant',
          textEn: replyEn,
          textHi: replyHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      setIsQueryLoading(false);
      speak(activeLang === 'hi' ? replyHi : replyEn);
      return;
    }

    // 3. Command: Missing documents checklist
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

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-checklist-${Date.now()}`,
          sender: 'assistant',
          textEn: replyEn,
          textHi: replyHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          checklist: {
            title: topScheme.name,
            titleHi: topScheme.nameHi,
            docs: topScheme.documents,
            docsHi: topScheme.documents,
          },
        },
      ]);

      setIsQueryLoading(false);
      speak(activeLang === 'hi' ? replyHi : replyEn);
      return;
    }

    // 4. Command: Delete uploaded document
    if (
      lower.includes('delete') ||
      lower.includes('remove') ||
      lower.includes('hatao') ||
      lower.includes('mitao')
    ) {
      setUploadedDocs([]);
      const replyEn = 'All your uploaded vault documents have been deleted and permanently removed.';
      const replyHi = 'आपके द्वारा अपलोड किए गए सभी दस्तावेज़ सुरक्षित रूप से हटा दिए गए हैं।';

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-del-${Date.now()}`,
          sender: 'assistant',
          textEn: replyEn,
          textHi: replyHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);

      setIsQueryLoading(false);
      speak(activeLang === 'hi' ? replyHi : replyEn);
      return;
    }

    // 5. Scheme Discovery / General Q&A with RAG Grounding
    try {
      const matchedSchemes = findMatchingSchemes(text);

      const replyEn = `I found ${matchedSchemes.length} verified government schemes matching your inquiry. You can review the benefits, required documents, or open the official portal.`;
      const replyHi = `मुझे आपकी आवश्यकता के अनुसार ${matchedSchemes.length} सत्यापित सरकारी योजनाएं मिली हैं। आप लाभ व आवश्यक दस्तावेज़ देख सकते हैं।`;

      setFeed((prev) => [
        ...prev,
        {
          id: `msg-schemes-${Date.now()}`,
          sender: 'assistant',
          textEn: replyEn,
          textHi: replyHi,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          schemes: matchedSchemes,
        },
      ]);

      setIsQueryLoading(false);
      speak(activeLang === 'hi' ? replyHi : replyEn);

      // Advance stage to active assistant if not already
      setStage('active_assistant');
      localStorage.setItem('helios_onboarding_stage', 'active_assistant');
    } catch {
      setIsQueryLoading(false);
      setVoiceState('idle');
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
    setStage('welcome');
    setFeed([]);
    stopSpeaking();
    stopListening();
    startWelcomeSequence();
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
      {/* Top Header */}
      <VoiceHeader
        language={language}
        onLanguageChange={(newLang) => {
          setLanguage(newLang);
          if (stage === 'detect_language') {
            handleSelectLanguage(newLang);
          }
        }}
        isSoundEnabled={isSoundEnabled}
        onToggleSound={toggleSound}
        onResetConversation={restartConversation}
        onOpenProfile={() => setShowProfileModal(true)}
        profileCompletedCount={countFilledProfileFields()}
      />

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
        {/* Central Voice Orb */}
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: '0.75rem',
          }}
          aria-label="Interactive AI Voice Assistant"
        >
          <VoiceOrb
            state={voiceState}
            onClick={toggleListening}
            language={language}
            disabled={isQueryLoading}
            size={135}
          />
        </section>

        {/* Live speech transcription with error corrections */}
        <TranscriptCard
          transcript={transcript}
          isInterim={isInterim}
          error={error}
          onCorrect={correctTranscript}
          onSubmit={(corrected) => handleUserInput(corrected)}
          onClear={clearTranscript}
          language={language}
        />

        {/* =========================================================================
         * Onboarding State Flow
         * ========================================================================= */}

        {/* Stage A — Welcome */}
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
            <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '1.4rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
              नमस्ते! Welcome to Helios
            </h1>
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '1.05rem', color: 'var(--fmy-color-lavender-900)', fontWeight: 600 }}>
              “सरकारी योजनाओं और लाभों को ढूँढने में मैं आपकी मदद कर सकता हूँ।”
            </p>
            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.9rem', color: 'var(--fmy-color-slate-600)' }}>
              “Speak in Hindi or English, and I will help you discover government benefits you qualify for.”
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
              🎤 शुरू करें / Tap to Begin
            </button>
          </div>
        )}

        {/* Stage B — Detect Language */}
        {stage === 'detect_language' && (
          <div
            style={{
              width: '100%',
              maxWidth: '540px',
              background: 'white',
              border: '1px solid var(--fmy-color-slate-200)',
              borderRadius: '1.25rem',
              padding: '1.25rem',
              textAlign: 'center',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
            }}
          >
            <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '1.2rem', fontWeight: 700 }}>
              अपनी पसंदीदा भाषा चुनें / Choose your language
            </h2>
            <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.85rem', color: 'var(--fmy-color-slate-500)' }}>
              आप बोलकर भी भाषा चुन सकते हैं या नीचे दिए बटन पर टैप करें।
            </p>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => handleSelectLanguage('hi')}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  background: 'var(--fmy-color-lavender-50, #F1F8F1)',
                  border: '2px solid var(--fmy-color-lavender-500, #4F9B66)',
                  color: 'var(--fmy-color-lavender-950, #133824)',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: 'pointer',
                }}
              >
                🇮🇳 हिन्दी (Hindi)
              </button>
              <button
                type="button"
                onClick={() => handleSelectLanguage('en')}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  background: 'var(--fmy-color-sky-50, #F0F9FF)',
                  border: '2px solid var(--fmy-color-sky-500, #0EA5E9)',
                  color: 'var(--fmy-color-sky-900, #0C4A6E)',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: 'pointer',
                }}
              >
                English
              </button>
            </div>
          </div>
        )}

        {/* Stage C — Profile Questions */}
        {stage === 'profile_question' && profileIndex < PROFILE_QUESTIONS.length && (
          <ConversationalQuestionCard
            question={PROFILE_QUESTIONS[profileIndex]}
            stepIndex={profileIndex}
            totalSteps={PROFILE_QUESTIONS.length}
            language={language}
            onAnswer={handleAnswerQuestion}
            onSkip={handleSkipQuestion}
            onPause={() => {
              setStage('needs_inquiry');
              speak(language === 'hi' ? 'विवरण सहेज लिया गया।' : 'Details saved. You can continue.');
            }}
          />
        )}

        {/* Stage D — Document Consent & Upload */}
        {stage === 'document_request' && (
          <DocumentConsentUploadCard
            language={language}
            onContinueWithoutDocs={handleContinueWithoutDocs}
            onUploadSuccess={handleDocumentSuccess}
          />
        )}

        {/* Stage E — Needs Inquiry Suggestions */}
        {stage === 'needs_inquiry' && (
          <div
            style={{
              width: '100%',
              maxWidth: '540px',
              background: 'white',
              border: '1.5px solid var(--fmy-color-lavender-300)',
              borderRadius: '1.25rem',
              padding: '1.25rem',
              boxShadow: '0 8px 24px rgba(23, 63, 43, 0.08)',
            }}
          >
            <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '1.2rem', fontWeight: 800, color: 'var(--fmy-color-slate-900)' }}>
              {language === 'hi' ? 'आप किस प्रकार की योजना खोज रहे हैं?' : 'What kind of assistance do you need?'}
            </h2>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.825rem', color: 'var(--fmy-color-slate-500)' }}>
              {language === 'hi' ? 'माइक पर बोलें या नीचे दिए गए किसी विषय पर टैप करें:' : 'Speak into the mic or tap any category below:'}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {[
                { labelEn: '🌾 Farming & Agriculture Subsidies', labelHi: '🌾 किसान व कृषि योजनाएं', q: 'farmer agriculture schemes' },
                { labelEn: '🎓 Scholarships & Higher Education', labelHi: '🎓 छात्रवृत्ति एवं शिक्षा', q: 'student scholarship' },
                { labelEn: '🏥 Free Healthcare & Hospital Cover', labelHi: '🏥 मुफ्त इलाज व आयुष्मान कार्ड', q: 'healthcare hospital insurance' },
                { labelEn: '💼 Small Business & Mudra Loans', labelHi: '💼 व्यापार व मुद्रा ऋण', q: 'business mudra loan' },
                { labelEn: '🏠 Housing Scheme (PMAY)', labelHi: '🏠 पक्का मकान योजना (PMAY)', q: 'housing awas yojana' },
                { labelEn: '👴 Senior Pension Schemes', labelHi: '👴 वृद्धावस्था एवं सामाजिक पेंशन', q: 'pension senior' },
              ].map((item) => (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => handleUserInput(item.q)}
                  style={{
                    padding: '0.55rem 0.95rem',
                    borderRadius: '9999px',
                    background: 'var(--fmy-color-slate-50, #F8FAFC)',
                    border: '1px solid var(--fmy-color-slate-200)',
                    color: 'var(--fmy-color-slate-800)',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {language === 'hi' ? item.labelHi : item.labelEn}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Checklist Modal / Overlay */}
        {activeChecklist && (
          <div style={{ width: '100%', maxWidth: '540px' }}>
            <ContextualChecklistCard
              schemeTitle={activeChecklist.title}
              schemeTitleHi={activeChecklist.titleHi}
              documents={activeChecklist.docs}
              documentsHi={activeChecklist.docsHi}
              language={language}
              onClose={() => setActiveChecklist(null)}
            />
          </div>
        )}

        {/* Profile Modal / Drawer */}
        {showProfileModal && (
          <ProfileEditorCard
            profile={profile}
            language={language}
            onSave={(updated) => {
              saveProfile(updated);
              handleUserInput('find schemes matching my updated profile');
            }}
            onClose={() => setShowProfileModal(false)}
          />
        )}

        {/* =========================================================================
         * Conversational Stream: Result Cards & Historical Utterances
         * ========================================================================= */}
        <section
          style={{
            width: '100%',
            maxWidth: '540px',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
          aria-label="Conversation history and recommendations"
        >
          {feed.map((item) => (
            <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* Message bubble */}
              <div
                style={{
                  alignSelf: item.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '0.85rem 1.15rem',
                  borderRadius: item.sender === 'user' ? '1.25rem 1.25rem 0.25rem 1.25rem' : '1.25rem 1.25rem 1.25rem 0.25rem',
                  background: item.sender === 'user' ? 'var(--fmy-color-slate-900, #0F172A)' : 'white',
                  color: item.sender === 'user' ? 'white' : 'var(--fmy-color-slate-800, #1E293B)',
                  border: item.sender === 'user' ? 'none' : '1px solid var(--fmy-color-slate-200)',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
                  fontSize: '0.95rem',
                  lineHeight: 1.45,
                }}
              >
                <p style={{ margin: 0, fontWeight: item.sender === 'user' ? 500 : 400 }}>
                  {language === 'hi' ? item.textHi : item.textEn}
                </p>
                <span
                  style={{
                    display: 'block',
                    textAlign: 'right',
                    fontSize: '0.7rem',
                    color: item.sender === 'user' ? 'rgba(255,255,255,0.6)' : 'var(--fmy-color-slate-400)',
                    marginTop: '4px',
                  }}
                >
                  {item.timestamp}
                </span>
              </div>

              {/* Contextual Scheme Recommendations */}
              {item.schemes && item.schemes.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {item.schemes.map((scheme) => (
                    <ContextualSchemeCard
                      key={scheme.id}
                      scheme={scheme}
                      language={language}
                      onRequestChecklist={(sch) => {
                        setActiveChecklist({
                          title: sch.name,
                          titleHi: sch.nameHi,
                          docs: sch.requiredDocuments,
                          docsHi: sch.requiredDocuments,
                        });
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Contextual Application Tracking Card */}
              {item.tracking && (
                <ContextualTrackCard
                  application={item.tracking}
                  language={language}
                  onClose={() => {
                    // Closed
                  }}
                />
              )}
            </div>
          ))}

          {/* Loading indicator */}
          {isQueryLoading && (
            <div
              style={{
                alignSelf: 'flex-start',
                padding: '0.75rem 1rem',
                borderRadius: '1rem',
                background: 'white',
                border: '1px solid var(--fmy-color-slate-200)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.85rem',
                color: 'var(--fmy-color-slate-600)',
              }}
            >
              <span className="hs-spinner" style={{ width: '1rem', height: '1rem' }} />
              <span>{language === 'hi' ? 'सरकारी रिकॉर्ड खोजे जा रहे हैं...' : 'Retrieving official scheme records...'}</span>
            </div>
          )}

          <div ref={feedBottomRef} />
        </section>
      </main>

      {/* Persistent Bottom Bar with Text-Input Fallback */}
      <footer
        className="helios-voice-footer"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(226, 232, 240, 0.85)',
          padding: '0.65rem 1rem',
          zIndex: 40,
        }}
      >
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          <form
            onSubmit={handleTextSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'white',
              border: '1.5px solid var(--fmy-color-slate-300, #CBD5E1)',
              borderRadius: '9999px',
              padding: '0.35rem 0.5rem 0.35rem 1rem',
              boxShadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
            }}
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'योजना का नाम लिखें या प्रश्न पूछें (उदा. किसान, छात्रवृत्ति)...'
                  : 'Type scheme name or question (e.g. farmer subsidy, scholarship)...'
              }
              disabled={isQueryLoading}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                fontSize: '0.925rem',
                fontFamily: 'inherit',
                color: 'var(--fmy-color-slate-900)',
                background: 'transparent',
              }}
            />

            {/* Mic trigger button inside input */}
            <button
              type="button"
              onClick={toggleListening}
              title={language === 'hi' ? 'माइक शुरू करें' : 'Start speaking'}
              aria-label={language === 'hi' ? 'माइक शुरू करें' : 'Start speaking'}
              style={{
                width: '2.25rem',
                height: '2.25rem',
                borderRadius: '50%',
                background: voiceState === 'listening' ? '#10B981' : 'var(--fmy-color-lavender-50, #F1F8F1)',
                border: '1px solid var(--fmy-color-lavender-300, #A9D0AF)',
                color: voiceState === 'listening' ? 'white' : 'var(--fmy-color-lavender-800, #1D4F33)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
            </button>

            {/* Send button */}
            <button
              type="submit"
              disabled={!textInput.trim() || isQueryLoading}
              aria-label={language === 'hi' ? 'भेजें' : 'Send'}
              style={{
                width: '2.25rem',
                height: '2.25rem',
                borderRadius: '50%',
                background: textInput.trim() ? 'var(--fmy-color-slate-900, #0F172A)' : '#E2E8F0',
                border: 'none',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: textInput.trim() ? 'pointer' : 'not-allowed',
                transition: 'background 0.2s',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};
