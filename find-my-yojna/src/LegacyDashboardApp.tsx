import { useState, useMemo, useCallback, useEffect, useRef, type CSSProperties } from 'react';
import {
  Compass,
  ShieldCheck,
  Shield,
  TrendingUp,
  FileText,
  MapPin,
  Workflow,
  Bell,
  Route,
  User,
  Search,
  Sparkles,
  UploadCloud,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Bookmark,
  Info,
  Home as HomeIcon,
  X,
  ShieldAlert,
  HelpCircle,
  Menu,
  CheckCircle2,
  Lock,
  RefreshCw,
  LogOut,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Apple,
  Mic,
  MicOff,
} from 'lucide-react';

import { BRAND_NAME } from './constants/brand';
import { AIOrb, ChatComposer, ChatMessage, SourceCitation, SuggestedPromptCard, TypingIndicator } from './components/assistant';
import { Badge, Button, Modal, Select, Tabs } from './components/ui';
import { DocumentCard, DocumentStatus, DocumentUploadZone } from './components/documents';
import { NotificationCard } from './components/notifications';
import {
  REAL_SCHEMES,
  INDIAN_STATES,
  type SchemeItem,
} from './data/real-schemes';
import {
  MOCK_TRUST_SCAN_REPORTS,
  MOCK_PULSE_UPDATES,
  MOCK_SIGNALS,
  MOCK_APPLICATIONS,
} from './data';
import type { SchemeVerificationReport } from './types/scheme-verification-report';

// ============================================================================
// BILINGUAL TRANSLATION DICTIONARY
// ============================================================================

const PREVIEW_EMAIL_CODE = '123456';

const UI_STRINGS = {
  en: {
    tagline: 'Government benefits, made easier.',
    home: 'Home',
    discover: 'Discover',
    match: 'Match',
    trustScan: 'TrustScan',
    pulse: 'Pulse',
    vault: 'Vault',
    signals: 'Signals',
    track: 'Track',
    you: 'You',
    novaGuide: 'Ask Nova',
    searchPlaceholder: 'Search schemes by name, ministry, or benefit...',
    searchBtn: 'Search',
    allCategories: 'All Categories',
    agriculture: 'Agriculture',
    healthcare: 'Healthcare',
    housing: 'Housing',
    energy: 'Energy',
    finance: 'Finance',
    viewDetails: 'View Details',
    save: 'Save',
    saved: 'Saved',
    applyOfficial: 'Apply on Official Portal',
    benefits: 'Key Benefits',
    eligibilityCriteria: 'Eligibility Criteria',
    documentsRequired: 'Documents Needed',
    ministry: 'Ministry',
    checkEligibilityTitle: 'Check Your Household Eligibility',
    checkEligibilityDesc: 'Answer 5 quick demographic questions to match verified welfare schemes with transparent criteria reasons.',
    startEligibility: 'Start Free Check',
    trustScanHeroTitle: 'Verify Suspicious Scheme Links & Claims',
    trustScanHeroDesc: 'Protect your family from fraudulent SMS, WhatsApp forwards, and fake portals. We cross-check authoritative .gov.in gazettes.',
    verifyInputPlaceholder: 'Paste suspicious link (URL) or message text...',
    verifyButton: 'Verify Authenticity',
    featuredSchemes: 'Continue exploring',
    howItWorks: 'How Find My Yojna Works',
    howStep1Title: '1. Discover or Match',
    howStep1Desc: 'Browse verified schemes or take our 5-question check to find what fits your household income and occupation.',
    howStep2Title: '2. TrustScan Verification',
    howStep2Desc: 'Confirm authoritative .gov.in domains and flag scam processing fee requests before sharing confidential information.',
    howStep3Title: '3. Apply Directly on Official Portals',
    howStep3Desc: 'We guide you with document checklists and direct routing to genuine government ministry application portals.',
    disclaimer: 'Find My Yojna is an independent citizen assistance platform. Never share Aadhaar OTP or banking passwords with unofficial websites.',
    readinessScore: 'Document Readiness',
    unreadNotifications: 'Unread Signals',
    liveMonitoring: 'Pulse Gazette Monitoring',
    applicationPipeline: 'Active Application Progress',
    profileSettings: 'Citizen Profile & Preferences',
    language: 'Language',
    theme: 'Appearance',
    light: 'Light',
    dark: 'Dark',
  },
  hi: {
    tagline: 'सरकारी योजनाएं और लाभ, अब और भी आसान।',
    home: 'होम',
    discover: 'योजनाएं खोजें',
    match: 'पात्रता मिलान',
    trustScan: 'ट्रस्ट-स्कैन',
    pulse: 'पल्स अपडेट',
    vault: 'दस्तावेज़ वॉल्ट',
    signals: 'सिग्नल्स',
    track: 'आवेदन स्थिति',
    you: 'आपकी प्रोफ़ाइल',
    novaGuide: 'नोवा से पूछें',
    searchPlaceholder: 'योजना का नाम, मंत्रालय या लाभ खोजें...',
    searchBtn: 'खोजें',
    allCategories: 'सभी श्रेणियां',
    agriculture: 'कृषि',
    healthcare: 'स्वास्थ्य',
    housing: 'आवास',
    energy: 'ऊर्जा',
    finance: 'वित्त',
    viewDetails: 'विवरण देखें',
    save: 'सहेजें',
    saved: 'सहेजा गया',
    applyOfficial: 'आधिकारिक पोर्टल पर आवेदन करें',
    benefits: 'मुख्य लाभ',
    eligibilityCriteria: 'पात्रता मानदंड',
    documentsRequired: 'आवश्यक दस्तावेज़',
    ministry: 'मंत्रालय',
    checkEligibilityTitle: 'अपनी पारिवारिक पात्रता तुरंत जांचें',
    checkEligibilityDesc: '5 आसान प्रश्नों के उत्तर देकर पारदर्शी कारणों के साथ जानिए कि आप किन सरकारी कल्याणकारी योजनाओं के पात्र हैं।',
    startEligibility: 'पात्रता जांच शुरू करें',
    trustScanHeroTitle: 'संदिग्ध योजना दावों और लिंक की सत्यता जांचें',
    trustScanHeroDesc: 'फर्जी एसएमएस, व्हाट्सएप संदेशों और अनधिकृत पोर्टलों से सावधान रहें। हम आधिकारिक .gov.in राजपत्र से सत्यापन करते हैं।',
    verifyInputPlaceholder: 'संदिग्ध लिंक या संदेश यहां पेस्ट करें...',
    verifyButton: 'सत्यापन करें',
    featuredSchemes: 'योजनाएं देखना जारी रखें',
    howItWorks: 'फाइंड माय योजना कैसे कार्य करता है?',
    howStep1Title: '1. खोजें या पात्रता मिलाएं',
    howStep1Desc: 'अपनी आय और व्यवसाय के अनुसार सत्यापित सरकारी योजनाएं आसानी से खोजें।',
    howStep2Title: '2. ट्रस्ट-स्कैन द्वारा सत्यापन',
    howStep2Desc: 'किसी भी अनधिकृत पोर्टल या शुल्क मांगने वाले धोखाधड़ी वाले दावों से सतर्क रहें।',
    howStep3Title: '3. सीधे आधिकारिक पोर्टल पर आवेदन',
    howStep3Desc: 'दस्तावेज़ सूची के साथ आधिकारिक सरकारी मंत्रालय के पोर्टल पर सुरक्षित आवेदन करें।',
    disclaimer: 'फाइंड माय योजना एक स्वतंत्र नागरिक सहायता मंच है। कभी भी अपना आधार ओटीपी या बैंक पिन साझा न करें।',
    readinessScore: 'दस्तावेज़ तत्परता',
    unreadNotifications: 'अपठित सिग्नल्स',
    liveMonitoring: 'पल्स राजपत्र निगरानी',
    applicationPipeline: 'सक्रिय आवेदन प्रगति',
    profileSettings: 'नागरिक प्रोफ़ाइल एवं सेटिंग्स',
    language: 'भाषा',
    theme: 'थीम',
    light: 'लाइट',
    dark: 'डार्क',
  },
};

function AnimatedBrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`fmy-brand-mark${small ? ' fmy-brand-mark--small' : ''}`} aria-hidden="true">
      <img className="fmy-brand-mark__logo" src="/images/find-my-yojana-logo.png" alt="" draggable={false} />
    </span>
  );
}

function TrustScanIcon({ size = 20, color }: { size?: number; color?: string }) {
  return (
    <span className="fmy-trustscan-icon" style={{ width: size, height: size, color }} aria-hidden="true">
      <Shield size={size * 0.86} strokeWidth={2.1} />
      <Search size={size * 0.5} strokeWidth={2.5} />
    </span>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Navigation & Core View State
  const [currentTab, setCurrentTab] = useState<
    'home' | 'discover' | 'match' | 'assistant' | 'chat' | 'trust-scan' | 'pulse' | 'vault' | 'signals' | 'track' | 'you'
  >('home');
  const [assistantListening, setAssistantListening] = useState(false);
  const [isAssistantTextMode, setIsAssistantTextMode] = useState(false);
  const [trackedApplicationId, setTrackedApplicationId] = useState(MOCK_APPLICATIONS[0]?.id ?? '');
  const trackedApplication = MOCK_APPLICATIONS.find(({ id }) => id === trackedApplicationId) ?? MOCK_APPLICATIONS[0];
  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginNotice, setLoginNotice] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'verify' | 'setup'>('login');
  const [signupName, setSignupName] = useState('');
  const [signupCode, setSignupCode] = useState('');
  const [setupState, setSetupState] = useState('');
  const [setupDistrict, setSetupDistrict] = useState('');
  const [setupAge, setSetupAge] = useState('');
  const [setupOccupation, setSetupOccupation] = useState('');
  const [setupIncome, setSetupIncome] = useState('');
  const [setupCategory, setSetupCategory] = useState('');

  // Language and fixed light appearance
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'hi'>('en');
  const isHi = selectedLanguage === 'hi';
  const t = UI_STRINGS[selectedLanguage];
  const isDarkMode = false;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.style.colorScheme = 'light';
    document.documentElement.lang = selectedLanguage;
  }, [selectedLanguage]);

  // Mobile drawer state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // User Profile State
  const [userName, setUserName] = useState<string>('Rahul');
  const [userState, setUserState] = useState<string>('Maharashtra');
  const [userDistrict, setUserDistrict] = useState<string>('Pune');
  const [gpsCoordinates, setGpsCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [userCategory, setUserCategory] = useState<string>('OBC');
  const [profileSection, setProfileSection] = useState<'account' | 'preferences'>('account');

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage(isHi ? 'यह ब्राउज़र स्थान पता नहीं कर सकता।' : 'Location detection is unavailable in this browser.');
      return;
    }

    setIsDetectingLocation(true);
    setLocationMessage('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationMessage(isHi ? 'वर्तमान स्थान पता चला।' : 'Current location detected.');
        setIsDetectingLocation(false);
      },
      (error) => {
        setLocationMessage(error.code === error.PERMISSION_DENIED
          ? (isHi ? 'स्थान की अनुमति दें और फिर प्रयास करें।' : 'Allow location access, then try again.')
          : (isHi ? 'स्थान नहीं मिला। फिर प्रयास करें।' : 'Could not detect location. Try again.'));
        setIsDetectingLocation(false);
      },
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 },
    );
  };

  // Bookmarked / Saved Schemes
  const [savedSchemeIds, setSavedSchemeIds] = useState<string[]>(['pm-kisan', 'ayushman-bharat']);

  // Scheme Details Modal
  const [selectedSchemeForModal, setSelectedSchemeForModal] = useState<SchemeItem | null>(null);

  // Discover Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('All States');

  // TrustScan Fact-Checker State
  const [trustScanInput, setTrustScanInput] = useState<string>('https://pmkisan.gov.in');
  const [activeTrustReport, setActiveTrustReport] = useState<SchemeVerificationReport>(MOCK_TRUST_SCAN_REPORTS[0]);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Match Eligibility Engine State
  const [eligibilityStep, setEligibilityStep] = useState<number>(1);
  const [isEligibilityComplete, setIsEligibilityComplete] = useState<boolean>(false);
  const [eligibilityAnswers, setEligibilityAnswers] = useState({
    state: 'Maharashtra',
    age: 34,
    incomeBracket: '1l_2.5l',
    category: 'obc',
    occupation: 'farmer',
  });
  const [matchedSchemes, setMatchedSchemes] = useState<Array<{ scheme: SchemeItem; reason: string }>>([]);

  // Document Vault State
  const [uploadedDocuments, setUploadedDocuments] = useState<
    Array<{ id: string; name: string; size: string; status: 'Verified' | 'Pending Review'; schemeTarget: string }>
  >([
    { id: 'doc-01', name: 'khasra_b1_land_record.pdf', size: '320 KB', status: 'Verified', schemeTarget: 'PM-KISAN' },
    { id: 'doc-02', name: 'income_certificate_2025_26.pdf', size: '240 KB', status: 'Verified', schemeTarget: 'Ayushman Bharat' },
    { id: 'doc-03', name: 'ration_card_nfsa.pdf', size: '410 KB', status: 'Pending Review', schemeTarget: 'PM Awas Yojana' },
  ]);
  const [uploadSuccessToast, setUploadSuccessToast] = useState<string | null>(null);
  const verifiedDocumentCount = uploadedDocuments.filter((document) => document.status === 'Verified').length;

  // Signals Notifications State
  const [notifications, setNotifications] = useState(MOCK_SIGNALS);
  const [signalsFilter, setSignalsFilter] = useState<'all' | 'unread'>('all');

  // Nova Assistant & Chat State
  const closeSchemeModal = useCallback(() => setSelectedSchemeForModal(null), []);
  const chatThreadRef = useRef<HTMLDivElement>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; sender: 'user' | 'nova'; text: string; time: string; citations?: string[] }>
  >([
    {
      id: 'msg-01',
      sender: 'nova',
      text: 'Hello! I am Nova, your government scheme guide. You can ask me about eligibility criteria, required documents, or application portals for any central or state welfare program.',
      time: 'Just now',
      citations: ['pmkisan.gov.in', 'india.gov.in'],
    },
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isNovaThinking, setIsNovaThinking] = useState<boolean>(false);

  // Calculate unread signals
  const unreadCount = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);

  // Handle Save / Bookmark
  const handleToggleSave = (schemeId: string) => {
    setSavedSchemeIds((prev) =>
      prev.includes(schemeId) ? prev.filter((id) => id !== schemeId) : [...prev, schemeId]
    );
  };

  // Run Eligibility Calculation
  const handleCalculateEligibility = () => {
    const results: Array<{ scheme: SchemeItem; reason: string }> = [];

    REAL_SCHEMES.forEach((scheme) => {
      let isEligible = true;
      const reasons: string[] = [];

      // Occupation check
      if (scheme.targetOccupations.length > 0 && !scheme.targetOccupations.includes(eligibilityAnswers.occupation)) {
        isEligible = false;
      } else {
        reasons.push(
          isHi
            ? `व्यवसाय (${eligibilityAnswers.occupation}) मानदंड के अनुकूल है`
            : `Occupation matches target group (${eligibilityAnswers.occupation})`
        );
      }

      // Age check
      if (eligibilityAnswers.age < scheme.minAge || eligibilityAnswers.age > scheme.maxAge) {
        isEligible = false;
      }

      // Income check
      const incomeMap: Record<string, number> = {
        below_1l: 90000,
        '1l_2.5l': 200000,
        '2.5l_5l': 380000,
        above_5l: 600000,
      };
      const estIncome = incomeMap[eligibilityAnswers.incomeBracket];
      if (estIncome !== undefined) {
        if (estIncome > scheme.maxIncomeInr) {
          isEligible = false;
        } else {
          reasons.push(
            isHi
              ? `वार्षिक आय सीमा (₹${(scheme.maxIncomeInr / 100000).toFixed(1)} लाख) के भीतर है`
              : `Household income within ceiling (₹${(scheme.maxIncomeInr / 100000).toFixed(1)} Lakh)`
          );
        }
      }

      // BPL / SC-ST requirement
      if (scheme.requiresBplOrScSt) {
        if (!['sc', 'st', 'bpl'].includes(eligibilityAnswers.category)) {
          isEligible = false;
        } else {
          reasons.push(
            isHi
              ? 'सामाजिक/राशन कार्ड श्रेणी प्राथमिकता के अनुरूप है'
              : 'Category meets targeted priority guidelines'
          );
        }
      }

      if (isEligible) {
        results.push({
          scheme,
          reason: reasons.join(' • '),
        });
      }
    });

    setMatchedSchemes(results);
    setIsEligibilityComplete(true);
  };

  // Run TrustScan Check
  const handleRunTrustScan = (queryToScan?: string) => {
    const target = queryToScan || trustScanInput;
    setIsVerifying(true);

    setTimeout(() => {
      // Find matching mock report or generate deterministic response
      const lower = target.toLowerCase();
      let matched = MOCK_TRUST_SCAN_REPORTS[0];

      if (lower.includes('kisan-relief') || lower.includes('.org') || lower.includes('fee')) {
        matched = MOCK_TRUST_SCAN_REPORTS[1];
      } else if (lower.includes('circular') || lower.includes('panchayat') || lower.includes('prd/2026')) {
        matched = MOCK_TRUST_SCAN_REPORTS[2];
      } else if (lower.includes('.xyz') || lower.includes('diwali') || lower.includes('bonus') || lower.includes('free-bonus')) {
        matched = MOCK_TRUST_SCAN_REPORTS[3] || {
          id: 'report-ts-scam',
          targetQueryOrUrl: target,
          overallState: 'confirmed_fraudulent',
          safetyScore: 8,
          executiveSummary:
            'Critical Alert: This domain operates on an anonymous .xyz registry, falsely mimics government emblems, and demands personal banking credentials. Government schemes never disburse lottery cash via unverified domains.',
          evidence: [
            {
              id: 'ev-scam-1',
              category: 'domain_verification',
              findingTitle: 'Unofficial Scam Top-Level Domain',
              detail: 'Uses .xyz domain registry not licensed or managed by the National Informatics Centre (NIC).',
              isPositive: false,
              riskLevel: 'high',
            },
            {
              id: 'ev-scam-2',
              category: 'credential_solicitation_check',
              findingTitle: 'Solicits Financial Credentials',
              detail: 'Demands UPI PIN and mobile OTP. Authentic government DBT portals transfer funds directly to Aadhaar-seeded accounts without requiring PINs.',
              isPositive: false,
              riskLevel: 'high',
            },
          ],
          confirmedClaims: [],
          conflicts: [],
          unknowns: [],
          officialSources: ['https://pmkisan.gov.in', 'https://cybercrime.gov.in'],
          safeNextSteps: [
            {
              stepNumber: 1,
              guidanceText: 'DO NOT share OTP, UPI PIN, or bank credentials on this website.',
              isCriticalWarning: true,
            },
            {
              stepNumber: 2,
              guidanceText: 'Report phishing SMS or WhatsApp messages to the National Cyber Crime Portal (1930 / cybercrime.gov.in).',
            },
          ],
          verifiedAt: '2026-02-18T10:00:00Z',
          analyzerVersion: '1.9.4-trustscan',
          isSyntheticReport: true,
        };
      } else if (lower.includes('.gov.in') || lower.includes('pmkisan') || lower.includes('pmjay')) {
        matched = MOCK_TRUST_SCAN_REPORTS[0];
      }

      setActiveTrustReport(matched);
      setIsVerifying(false);
    }, 450);
  };

  // Send Nova Message
  const handleSendNovaMessage = (customPrompt?: string) => {
    const textToSend = customPrompt || chatInput;
    if (!textToSend.trim()) return;

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user' as const,
      text: textToSend,
      time: 'Just now',
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setChatInput('');
    setIsNovaThinking(true);

    // Contextual intelligent responses
    setTimeout(() => {
      let reply = '';
      let citations = ['india.gov.in'];
      const q = textToSend.toLowerCase();

      if (q.includes('pm-kisan') || q.includes('kisan')) {
        reply =
          'Under PM-KISAN, small and marginal landholding farmers receive ₹6,000 per year directly into their bank accounts via DBT in three installments of ₹2,000 each. You must have cultivable land recorded in your revenue records (Khasra/Khatauni) and complete Aadhaar e-KYC.';
        citations = ['pmkisan.gov.in', 'agricoop.nic.in'];
      } else if (q.includes('ayushman') || q.includes('health') || q.includes('card')) {
        reply =
          'Ayushman Bharat (PM-JAY) provides cashless health coverage up to ₹5,00,000 per family per year for secondary and tertiary care. Recently, universal coverage has also been expanded to all Indian senior citizens aged 70+ under the Ayushman Vay Vandana initiative regardless of family income.';
        citations = ['pmjay.gov.in', 'nha.gov.in'];
      } else if (q.includes('mudra') || q.includes('loan') || q.includes('business')) {
        reply =
          'Pradhan Mantri Mudra Yojana offers collateral-free business loans up to ₹10 Lakh in three tiers: Shishu (up to ₹50,000), Kishore (₹50,001 to ₹5 Lakh), and Tarun (₹5 Lakh to ₹10 Lakh). Small shopkeepers, artisans, and service units are eligible with zero processing fees at public banks.';
        citations = ['mudra.org.in', 'financialservices.gov.in'];
      } else if (q.includes('solar') || q.includes('surya') || q.includes('electricity') || q.includes('bijli')) {
        reply =
          'PM Surya Ghar: Muft Bijli Yojana provides central subsidies up to ₹78,000 for installing rooftop solar up to 3 kW, providing up to 300 units of free monthly electricity. Make sure you apply only via the official national portal pmsuryaghar.gov.in.';
        citations = ['pmsuryaghar.gov.in', 'mnre.gov.in'];
      } else {
        reply = `I have analyzed your query regarding "${textToSend}". Welfare schemes in India disburse benefits directly via Aadhaar-linked DBT. I can guide you through eligibility criteria, required documents, or help verify official .gov.in links.`;
        citations = ['myscheme.gov.in', 'india.gov.in'];
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: `nova-${Date.now()}`,
          sender: 'nova',
          text: reply,
          time: 'Just now',
          citations,
        },
      ]);
      setIsNovaThinking(false);
    }, 600);
  };

  const submitNovaMessage = (message: string) => {
    setChatInput('');
    handleSendNovaMessage(message);
    setCurrentTab('chat');
  };

  useEffect(() => {
    if (!chatThreadRef.current) return;
    chatThreadRef.current.scrollTo({
      top: chatThreadRef.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [chatMessages, isNovaThinking, currentTab, isAssistantTextMode]);

  // Filtered schemes for Discover
  const filteredSchemes = useMemo(() => {
    return REAL_SCHEMES.filter((scheme) => {
      const matchesSearch =
        searchQuery === '' ||
        scheme.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.nameHi.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.benefitOneLine.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scheme.ministry.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === 'all' || scheme.category.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  if (!hasEnteredApp) {
    return (
      <div className="hs-root fmy-login-root" style={{ fontFamily: 'var(--fmy-font-family-sans)' }}>
        <div className="fmy-status-bar" aria-label="Phone status bar">
          <time>{new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</time>
          <span className="fmy-status-icons" aria-hidden="true"><i /><i /><i /></span>
        </div>
        <main className={`fmy-login-main fmy-login-main--${authMode}`}>
          <a className="fmy-login-brand" href="#home" aria-label="Find My Yojna">
            <AnimatedBrandMark small />
            <strong>{BRAND_NAME}</strong>
          </a>
          {authMode === 'login' && (
            <>
              <img className="fmy-login-illustration" src="/images/login-family.png" alt="An Indian couple reviewing a government scheme application together" />
              <section className="fmy-login-auth-heading">
                <h1>{isHi ? 'लॉगिन' : 'Login'}</h1>
              </section>
              <form className="fmy-login-form" onSubmit={(event) => {
                event.preventDefault();
                setLoginNotice('Sign-in is not connected in this preview. Continue as a guest to explore.');
              }}>
                <label className="fmy-sr-only" htmlFor="fmy-login-email">Email</label>
                <div className="fmy-login-field">
                  <Mail size={16} aria-hidden="true" />
                  <input id="fmy-login-email" type="email" autoComplete="email" placeholder="Email" required value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} />
                </div>
                <label className="fmy-sr-only" htmlFor="fmy-login-password">Password</label>
                <div className="fmy-login-field">
                  <LockKeyhole size={16} aria-hidden="true" />
                  <input id="fmy-login-password" type={showLoginPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Password" required value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} />
                  <button type="button" className="fmy-login-password-toggle" aria-label={showLoginPassword ? 'Hide password' : 'Show password'} aria-pressed={showLoginPassword} onClick={() => setShowLoginPassword((value) => !value)}>
                    {showLoginPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <button className="fmy-login-forgot" type="button" onClick={() => setLoginNotice('Password reset is not connected in this preview.')}>Forgot Password?</button>
                <button className="fmy-login-submit" type="submit">Login</button>
                {loginNotice && <p className="fmy-login-notice" role="status">{loginNotice}</p>}
              </form>
              <div className="fmy-login-divider" aria-hidden="true"><span>or</span></div>
              <div className="fmy-login-providers">
                <button className="fmy-login-provider" type="button" onClick={() => setLoginNotice('Google sign-in is not connected in this preview.')}><span className="fmy-login-google-mark" aria-hidden="true">G</span> Continue with Google</button>
                <button className="fmy-login-provider fmy-login-provider--apple" type="button" onClick={() => setLoginNotice('Apple sign-in is not connected in this preview.')}><Apple size={17} aria-hidden="true" /> Continue with Apple</button>
              </div>
              <button className="fmy-login-guest" type="button" onClick={() => { setLoginNotice(''); setHasEnteredApp(true); }}>Continue as Guest</button>
              <p className="fmy-login-signup">Need an account? <button type="button" onClick={() => { setLoginNotice(''); setAuthMode('signup'); }}>Sign up</button></p>
            </>
          )}

          {authMode === 'signup' && (
            <>
              <section className="fmy-login-auth-heading">
                <h1>Create an account</h1>
                <p>Start with the basics. We’ll help find schemes that fit.</p>
              </section>
              <form className="fmy-login-form fmy-signup-form" onSubmit={(event) => { event.preventDefault(); setLoginNotice(''); setAuthMode('verify'); }}>
                <label htmlFor="fmy-signup-name">Full name</label>
                <div className="fmy-login-field">
                  <User size={16} aria-hidden="true" />
                  <input id="fmy-signup-name" type="text" autoComplete="name" placeholder="Enter your full name" minLength={2} required value={signupName} onChange={(event) => setSignupName(event.target.value)} />
                </div>
                <label htmlFor="fmy-signup-email">Email</label>
                <div className="fmy-login-field">
                  <Mail size={16} aria-hidden="true" />
                  <input id="fmy-signup-email" type="email" autoComplete="email" placeholder="Enter your email" required value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} />
                </div>
                <button className="fmy-login-submit" type="submit">Send email code</button>
              </form>
              <div className="fmy-login-divider" aria-hidden="true"><span>or</span></div>
              <div className="fmy-login-providers">
                <button className="fmy-login-provider" type="button" onClick={() => setLoginNotice('Google account setup is not connected in this preview.')}><span className="fmy-login-google-mark" aria-hidden="true">G</span> Continue with Google</button>
                <button className="fmy-login-provider fmy-login-provider--apple" type="button" onClick={() => setLoginNotice('Apple account setup is not connected in this preview.')}><Apple size={17} aria-hidden="true" /> Continue with Apple</button>
              </div>
              {loginNotice && <p className="fmy-login-notice" role="status">{loginNotice}</p>}
              <p className="fmy-login-signup">Already have an account? <button type="button" onClick={() => { setLoginNotice(''); setAuthMode('login'); }}>Sign in</button></p>
            </>
          )}

          {authMode === 'verify' && (
            <>
              <section className="fmy-login-auth-heading">
                <h1>Check your email</h1>
                <p>Enter the 6-digit code for <strong>{loginEmail}</strong></p>
              </section>
              <div className="fmy-auth-preview-note" role="note">Preview only: no email is sent. Use code <strong>{PREVIEW_EMAIL_CODE}</strong> to continue.</div>
              <form className="fmy-login-form fmy-signup-form" onSubmit={(event) => {
                event.preventDefault();
                if (signupCode !== PREVIEW_EMAIL_CODE) { setLoginNotice('That code does not match. Use the preview code above.'); return; }
                setLoginNotice('');
                setAuthMode('setup');
              }}>
                <label htmlFor="fmy-signup-code">Verification code</label>
                <div className="fmy-login-field">
                  <LockKeyhole size={16} aria-hidden="true" />
                  <input id="fmy-signup-code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" pattern="[0-9]{6}" maxLength={6} required value={signupCode} onChange={(event) => setSignupCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
                </div>
                {loginNotice && <p className="fmy-login-notice" role="alert">{loginNotice}</p>}
                <button className="fmy-login-submit" type="submit">Verify email</button>
              </form>
              <p className="fmy-login-signup"><button type="button" onClick={() => { setLoginNotice(''); setAuthMode('signup'); }}>Back to sign up</button></p>
            </>
          )}

          {authMode === 'setup' && (
            <>
              <section className="fmy-login-auth-heading">
                <h1>Personalise your schemes</h1>
                <p>Tell us a little about your household to find relevant support.</p>
              </section>
              <form className="fmy-onboarding-form" onSubmit={(event) => {
                event.preventDefault();
                setUserName(signupName.trim());
                setUserState(setupState);
                setUserDistrict(setupDistrict.trim());
                setUserCategory(setupCategory ? (setupCategory === 'general' ? 'General' : setupCategory.toUpperCase()) : 'Prefer not to say');
                setEligibilityAnswers((answers) => ({ ...answers, state: setupState, age: Number(setupAge), occupation: setupOccupation, incomeBracket: setupIncome, category: setupCategory }));
                setLoginNotice('');
                setCurrentTab('home');
                setHasEnteredApp(true);
              }}>
                <div className="fmy-onboarding-grid">
                  <label className="fmy-onboarding-field"><span>State <b>Required</b></span><select value={setupState} onChange={(event) => setSetupState(event.target.value)} required><option value="" disabled>Select state</option>{INDIAN_STATES.slice(1).map((state) => <option key={state} value={state}>{state}</option>)}</select></label>
                  <label className="fmy-onboarding-field"><span>District <small>Optional</small></span><input type="text" autoComplete="address-level2" placeholder="Your district" value={setupDistrict} onChange={(event) => setSetupDistrict(event.target.value)} /></label>
                  <label className="fmy-onboarding-field"><span>Age <b>Required</b></span><input type="number" inputMode="numeric" min={1} max={120} placeholder="Your age" value={setupAge} onChange={(event) => setSetupAge(event.target.value)} required /></label>
                  <label className="fmy-onboarding-field"><span>Work or occupation <b>Required</b></span><select value={setupOccupation} onChange={(event) => setSetupOccupation(event.target.value)} required><option value="" disabled>Select occupation</option><option value="farmer">Farmer / cultivator</option><option value="small_business">Small business / artisan</option><option value="laborer">Daily wage / construction worker</option><option value="salaried">Salaried employee</option><option value="homemaker">Homemaker</option><option value="student">Student</option></select></label>
                  <label className="fmy-onboarding-field"><span>Annual household income <small>Optional</small></span><select value={setupIncome} onChange={(event) => setSetupIncome(event.target.value)}><option value="">Prefer not to say</option><option value="below_1l">Below ₹1 lakh</option><option value="1l_2.5l">₹1–2.5 lakh</option><option value="2.5l_5l">₹2.5–5 lakh</option><option value="above_5l">Above ₹5 lakh</option></select></label>
                  <label className="fmy-onboarding-field"><span>Social category <small>Optional</small></span><select value={setupCategory} onChange={(event) => setSetupCategory(event.target.value)}><option value="">Prefer not to say</option><option value="general">General</option><option value="obc">OBC</option><option value="sc">SC</option><option value="st">ST</option><option value="bpl">BPL / Antyodaya card holder</option></select></label>
                </div>
                <p className="fmy-onboarding-privacy">These details help match schemes and can be changed later. This preview keeps them only for this page session; we never ask for Aadhaar or bank credentials.</p>
                <button className="fmy-login-submit" type="submit">Finish setup</button>
              </form>
            </>
          )}
        </main>
      </div>
    );
  }

  return (
    <div
      className={`hs-root ${currentTab === 'chat' ? 'fmy-chat-active' : ''} ${currentTab === 'assistant' ? 'fmy-assistant-active' : ''}`}
      style={{
        minHeight: '100vh',
        background: 'var(--fmy-bg-canvas)',
        color: 'var(--fmy-text-primary)',
        fontFamily: 'var(--fmy-font-family-sans)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div className="fmy-status-bar" aria-label="Phone status bar">
        <time>{new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</time>
        <span className="fmy-status-icons" aria-hidden="true"><i /><i /><i /></span>
      </div>
      {/* ================================================================== */}
      {/* 1. MASTER HEADER & BRAND NAVIGATION */}
      {/* ================================================================== */}
      <header
        className="fmy-app-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 90,
          background: isDarkMode ? '#1A1829' : '#FFFFFF',
          borderBottom: '1px solid var(--fmy-border-default)',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        }}
      >
        <div
          className="fmy-header-row"
          style={{
            maxWidth: 1240,
            margin: '0 auto',
            padding: '0.65rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          {/* Brand Logo & Tagline */}
          <div
            className="fmy-brand"
            onClick={() => setCurrentTab('home')}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setCurrentTab('home'); } }}
            role="button"
            tabIndex={0}
            aria-label="Go to Find My Yojna home"
            style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', cursor: 'pointer' }}
          >
            <AnimatedBrandMark />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="fmy-brand-name"
                  style={{
                    fontFamily: 'var(--fmy-font-family-display)',
                    fontWeight: 700,
                    fontSize: '1.15rem',
                    letterSpacing: '-0.02em',
                    color: isDarkMode ? '#F8FAFC' : '#202421',
                    lineHeight: 1.1,
                  }}
                >
                  {BRAND_NAME}
                </span>
                <span className="fmy-pro-badge"
                  style={{
                    background: 'var(--fmy-brand-primary-light)',
                    color: 'var(--fmy-brand-primary)',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: 4,
                  }}
                >
                  PRO
                </span>
              </div>
              <span className="fmy-brand-tagline"
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--fmy-text-muted)',
                  display: 'block',
                  lineHeight: 1.2,
                }}
              >
                {t.tagline}
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            style={{
              display: 'none',
              gap: '0.35rem',
              alignItems: 'center',
            }}
            className="fmy-desktop-nav"
          >
            {[
              { id: 'home', label: t.home, icon: HomeIcon },
              { id: 'discover', label: t.discover, icon: Compass },
              { id: 'match', label: t.match, icon: ShieldCheck },
              { id: 'assistant', label: t.novaGuide, icon: Sparkles },
              { id: 'trust-scan', label: t.trustScan, icon: TrustScanIcon },
              { id: 'pulse', label: t.pulse, icon: TrendingUp },
              { id: 'vault', label: t.vault, icon: FileText },
              { id: 'signals', label: t.signals, icon: Bell, badge: unreadCount },
              { id: 'track', label: t.track, icon: Workflow },
              { id: 'you', label: t.you, icon: User },
            ].map((item) => {
              const IconComp = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentTab(item.id as any)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0.45rem 0.85rem',
                    borderRadius: 8,
                    fontSize: '0.85rem',
                    fontWeight: isActive ? 600 : 500,
                    background: isActive ? 'var(--fmy-brand-primary-light)' : 'transparent',
                    color: isActive ? 'var(--fmy-brand-primary)' : 'var(--fmy-text-secondary)',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    position: 'relative',
                  }}
                >
                  <IconComp size={16} />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      style={{
                        background: '#C54848',
                        color: '#FFFFFF',
                        borderRadius: 999,
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        padding: '1px 5px',
                        marginLeft: 2,
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick Actions: Nova Trigger, Language, Theme */}
          <div className="fmy-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {/* Nova Assistant Trigger */}
            <button
              type="button"
              onClick={() => setCurrentTab('assistant')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'var(--fmy-gradient-brand)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 8,
                padding: '0.45rem 0.85rem',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(31, 107, 67, 0.25)',
              }}
              aria-label="Open Nova assistant"
              className="fmy-nova-trigger"
            >
              <Sparkles size={15} />
              <span className="fmy-nova-label">{t.novaGuide}</span>
            </button>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={() => setSelectedLanguage(isHi ? 'en' : 'hi')}
              style={{
                background: isDarkMode ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                color: 'var(--fmy-brand-primary)',
                border: '1px solid var(--fmy-border-default)',
                borderRadius: 8,
                padding: '0.4rem 0.75rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Toggle English / हिंदी"
              className="fmy-language-button"
            >
              {isHi ? 'English' : 'हिंदी'}
            </button>

            {/* Mobile Menu Hamburger */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="fmy-mobile-menu-btn"
              style={{
                background: 'transparent',
                border: '1px solid var(--fmy-border-default)',
                borderRadius: 8,
                width: 36,
                height: 36,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'inherit',
                cursor: 'pointer',
              }}
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown Drawer */}
        {isMobileMenuOpen && (
          <div
            style={{
              background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
              borderTop: '1px solid var(--fmy-border-default)',
              padding: '0.75rem 1rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '0.5rem',
            }}
          >
            {[
              { id: 'home', label: t.home, icon: HomeIcon },
              { id: 'discover', label: t.discover, icon: Compass },
              { id: 'match', label: t.match, icon: ShieldCheck },
              { id: 'assistant', label: t.novaGuide, icon: Sparkles },
              { id: 'trust-scan', label: t.trustScan, icon: TrustScanIcon },
              { id: 'pulse', label: t.pulse, icon: TrendingUp },
              { id: 'vault', label: t.vault, icon: FileText },
              { id: 'signals', label: t.signals, icon: Bell },
              { id: 'track', label: t.track, icon: Workflow },
              { id: 'you', label: t.you, icon: User },
            ].map((item) => {
              const IconC = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCurrentTab(item.id as any);
                    setIsMobileMenuOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.65rem 0.25rem',
                    borderRadius: 8,
                    background: isActive ? 'var(--fmy-brand-primary-light)' : 'var(--fmy-surface-sunken)',
                    color: isActive ? 'var(--fmy-brand-primary)' : 'inherit',
                    border: '1px solid var(--fmy-border-default)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <IconC size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* ================================================================== */}
      {/* 2. MAIN APPLICATION CONTENT AREA */}
      {/* ================================================================== */}
      <main
        className="fmy-main-content"
        style={{
          flex: 1,
          maxWidth: 1240,
          width: '100%',
          margin: '0 auto',
          padding: '1.25rem 1rem 5rem 1rem',
          boxSizing: 'border-box',
        }}
      >
        {/* ============================================================== */}
        {/* TAB 1: HOME (PUBLIC LANDING & OVERVIEW) */}
        {/* ============================================================== */}
        {currentTab === 'home' && (
          <div className="fmy-home-screen">
            <header className="fmy-home-greeting">
              <div>
                <h1>{isHi ? 'नमस्ते, ' + userName.trim().split(/\s+/)[0] : 'Namaste, ' + userName.trim().split(/\s+/)[0]}</h1>
                <p>{isHi ? 'सही सहायता खोजें, एक कदम में।' : 'Let’s find the support that fits.'}</p>
              </div>
              <button
                className="fmy-home-location"
                type="button"
                onClick={detectCurrentLocation}
                disabled={isDetectingLocation}
                aria-label={isHi ? 'वर्तमान GPS स्थान पता करें' : 'Auto-detect current GPS location'}
                title={isHi ? 'आपकी अनुमति के बाद GPS स्थान इस डिवाइस पर ही दिखाया जाएगा।' : 'After permission, GPS coordinates are shown on this device only.'}
              >
                <MapPin size={16} />
                <span>
                  <small>{isDetectingLocation ? (isHi ? 'खोज रहे हैं' : 'DETECTING…') : gpsCoordinates ? 'GPS LOCATION' : locationMessage ? (isHi ? 'फिर प्रयास करें' : 'RETRY LOCATION') : (isHi ? 'स्थान' : 'LOCATION')}</small>
                  <strong className={gpsCoordinates ? 'fmy-home-location-coords' : undefined}>
                    {gpsCoordinates ? `${gpsCoordinates.latitude.toFixed(2)}, ${gpsCoordinates.longitude.toFixed(2)}` : userDistrict || userState}
                  </strong>
                </span>
                <ArrowRight size={14} />
              </button>
              <span className="fmy-sr-only" role="status" aria-live="polite">{locationMessage}</span>
            </header>

            <form className="fmy-home-search" onSubmit={(event) => { event.preventDefault(); setCurrentTab('discover'); }}>
              <Search size={18} aria-hidden="true" />
              <input
                aria-label={isHi ? 'योजनाएं खोजें' : 'Search schemes'}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={isHi ? 'योजना या लाभ खोजें' : 'Search schemes or benefits'}
              />
              <button type="submit" aria-label={isHi ? 'खोजें' : 'Search'}><ArrowRight size={17} /></button>
            </form>

            <div className="fmy-home-actions">
              <button className="fmy-home-match-card" type="button" onClick={() => setCurrentTab('match')}>
                <span className="fmy-home-match-icon"><ShieldCheck size={19} /></span>
                <span className="fmy-home-match-copy"><strong>{isHi ? 'योजना खोजें' : 'Scheme Finder'}</strong></span>
                <span className="fmy-home-match-arrow"><ArrowRight size={18} /></span>
              </button>

              <button className="fmy-home-match-card fmy-home-trust-card" type="button" onClick={() => setCurrentTab('trust-scan')}>
                <span className="fmy-home-match-icon"><TrustScanIcon size={19} /></span>
                <span className="fmy-home-match-copy"><strong>{isHi ? 'लिंक जांचें' : 'Link Checker'}</strong></span>
                <span className="fmy-home-match-arrow"><ArrowRight size={18} /></span>
              </button>
            </div>

            <section className="fmy-home-section">
              <div className="fmy-home-section-heading">
                <div><h2>{isHi ? 'आवेदन' : 'Applications'}</h2></div>
                <span className="fmy-home-demo-tag">{isHi ? 'उदाहरण' : 'SAMPLE'}</span>
              </div>
              <div className="fmy-home-actions fmy-home-overview-actions">
                <button className="fmy-home-match-card" type="button" onClick={() => setCurrentTab('track')}>
                  <span className="fmy-home-match-icon"><Route size={19} /></span>
                  <span className="fmy-home-match-copy">
                    <strong>{trackedApplication ? (isHi ? 'वर्तमान आवेदन' : 'Current applications') : (isHi ? 'आवेदन ट्रैक करें' : 'Track application')}</strong>
                    {trackedApplication && <em>{trackedApplication.statusLabel}</em>}
                  </span>
                  <span className="fmy-home-match-arrow"><ArrowRight size={18} /></span>
                </button>
                <button className="fmy-home-match-card" type="button" onClick={() => setCurrentTab('pulse')}>
                  <span className="fmy-home-match-icon"><TrendingUp size={19} /></span>
                  <span className="fmy-home-match-copy">
                    <strong>{isHi ? 'अपडेट' : 'Updates'}</strong>
                    <em>{MOCK_PULSE_UPDATES.length} {isHi ? 'योजना अपडेट' : 'scheme updates'}</em>
                  </span>
                  <span className="fmy-home-match-arrow"><ArrowRight size={18} /></span>
                </button>
              </div>
            </section>

            <section className="fmy-home-section">
              <div className="fmy-home-section-heading">
                <div><h2>{isHi ? 'लोकप्रिय योजनाएं' : 'Popular schemes'}</h2></div>
                <button className="fmy-home-see-all" type="button" onClick={() => setCurrentTab('discover')}>{isHi ? 'सभी देखें' : 'See all'} <ArrowRight size={13} /></button>
              </div>
              <div className="fmy-home-scheme-list">
                {REAL_SCHEMES.slice(0, 2).map((scheme) => (
                  <article className="fmy-home-scheme-card" key={scheme.id}>
                    <div className="fmy-home-scheme-top">
                      <span>{isHi ? scheme.categoryHi : scheme.category}</span>
                      <button type="button" onClick={() => handleToggleSave(scheme.id)} aria-label={savedSchemeIds.includes(scheme.id) ? 'Remove saved scheme' : 'Save scheme'}>
                        <Bookmark size={16} fill={savedSchemeIds.includes(scheme.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <h3>{isHi ? scheme.nameHi : scheme.name}</h3>
                    <p>{isHi ? scheme.benefitOneLineHi : scheme.benefitOneLine}</p>
                    <button className="fmy-home-scheme-details" type="button" onClick={() => setSelectedSchemeForModal(scheme)}>{isHi ? 'योजना देखें' : 'View scheme'} <ArrowRight size={14} /></button>
                  </article>
                ))}
              </div>
            </section>

            <section className="fmy-home-section fmy-home-tools-section">
              <div className="fmy-home-section-heading"><div><h2>{isHi ? 'आपके टूल' : 'Useful tools'}</h2></div></div>
              <div className="fmy-home-tools">
                <button type="button" onClick={() => setCurrentTab('vault')}>
                  <span className="fmy-home-tool-icon fmy-home-tool-icon--vault"><FileText size={18} /></span>
                  <span><strong>{isHi ? 'दस्तावेज़ वॉल्ट' : 'Document vault'}</strong><small>{uploadedDocuments.length} {isHi ? 'दस्तावेज़' : 'documents saved'}</small></span><ArrowRight size={15} />
                </button>
              </div>
            </section>
          </div>
        )}
        {currentTab === 'assistant' && (
          <section className={`fmy-assistant-voice${isAssistantTextMode ? ' is-text-mode' : ''}`} aria-label="AI voice assistant">
            <button className="fmy-assistant-back" type="button" onClick={() => { setAssistantListening(false); setIsAssistantTextMode(false); setCurrentTab('home'); }} aria-label="Back to home">
              <ArrowLeft size={21} />
            </button>
            <div className={`fmy-assistant-orbit${assistantListening ? ' is-listening' : ''}`}>
              <div className="fmy-assistant-orbit__halo fmy-assistant-orbit__halo--outer" />
              <div className="fmy-assistant-orbit__halo fmy-assistant-orbit__halo--inner" />
              {Array.from({ length: 8 }, (_, index) => <i key={index} style={{ '--particle-angle': `${index * 45}deg` } as CSSProperties} />)}
              <AIOrb size={148} state={assistantListening ? 'listening' : 'idle'} label="Find My Yojna assistant" showRing={false} />
            </div>
            {isAssistantTextMode && (
              <div ref={chatThreadRef} className="fmy-assistant-chat-preview" aria-live="polite">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className={`fmy-chat-row fmy-chat-row--${msg.sender === 'user' ? 'user' : 'assistant'}`}>
                    <ChatMessage role={msg.sender === 'user' ? 'user' : 'assistant'} content={msg.text} timestamp={msg.time} />
                  </div>
                ))}
              </div>
            )}
            <div className={`fmy-assistant-waveform${assistantListening ? ' is-listening' : ''}`} aria-hidden="true">
              {Array.from({ length: 25 }, (_, index) => <i key={index} style={{ '--bar-delay': `${-index * 38}ms` } as CSSProperties} />)}
            </div>
            <div
              className="fmy-assistant-bottom-actions"
              onFocusCapture={() => { setIsAssistantTextMode(true); setAssistantListening(false); }}
            >
              <ChatComposer
                value={chatInput}
                onChange={setChatInput}
                onSubmit={submitNovaMessage}
                placeholder={isHi ? 'संदेश लिखें...' : 'Message...'}
                submitLabel={isHi ? 'संदेश भेजें' : 'Send message'}
              />
              <button
                className={`fmy-assistant-mic${assistantListening ? ' is-listening' : ''}`}
                type="button"
                onClick={() => { setIsAssistantTextMode(false); setAssistantListening((listening) => !listening); }}
                aria-label={assistantListening ? 'Stop listening' : 'Start listening'}
                aria-pressed={assistantListening}
              >
                {assistantListening ? <MicOff size={21} /> : <Mic size={21} />}
              </button>
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* TAB 2: DISCOVER (SCHEME SEARCH & BROWSE) */}
        {/* ============================================================== */}
        {currentTab === 'discover' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <h1
                className="fmy-discover-heading"
                style={{
                  fontFamily: 'var(--fmy-font-family-display)',
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  margin: 0,
                  color: isDarkMode ? '#F8FAFC' : '#202421',
                }}
              >
                {t.discover}
              </h1>
              <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                {isHi
                  ? 'सरकारी लाभों के लिए आधिकारिक योजनाएं देखें।'
                  : 'Browse verified government benefits by topic.'}
              </p>
            </div>

            {/* Search & State Filter Controls */}
            <div
              className="fmy-discover-controls"
              style={{
                display: 'flex',
                gap: '0.75rem',
                flexWrap: 'wrap',
                background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                padding: '0.85rem',
                borderRadius: 12,
                border: '1px solid var(--fmy-border-default)',
              }}
            >
              <div className="fmy-discover-search" style={{ position: 'relative', flex: 1, minWidth: 260 }}>
                <Search size={18} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--fmy-text-subtle)' }} />
                <input
                  className="fmy-discover-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.75rem 0.65rem 2.4rem',
                    borderRadius: 8,
                    border: '1px solid var(--fmy-border-default)',
                    fontSize: '0.875rem',
                    background: isDarkMode ? '#161426' : '#FFFFFF',
                    color: 'inherit',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <select
                className="fmy-discover-state"
                value={selectedStateFilter}
                onChange={(e) => setSelectedStateFilter(e.target.value)}
                style={{
                  padding: '0.65rem 1rem',
                  borderRadius: 8,
                  border: '1px solid var(--fmy-border-default)',
                  fontSize: '0.85rem',
                  background: isDarkMode ? '#161426' : '#FFFFFF',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter Pills */}
            <div className="fmy-discover-categories" style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: 4 }}>
              {[
                { id: 'all', label: t.allCategories },
                { id: 'agriculture', label: t.agriculture },
                { id: 'healthcare', label: t.healthcare },
                { id: 'housing', label: t.housing },
                { id: 'energy', label: t.energy },
                { id: 'finance', label: t.finance },
              ].map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`fmy-discover-category${isSelected ? ' is-selected' : ''}`}
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      background: isSelected ? 'var(--fmy-brand-primary)' : isDarkMode ? '#1E1B3A' : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : 'var(--fmy-text-secondary)',
                      border: '1px solid var(--fmy-border-default)',
                      borderRadius: 999,
                      padding: '0.4rem 0.95rem',
                      fontSize: '0.825rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Schemes Results Count */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.825rem', color: 'var(--fmy-text-muted)' }}>
                {isHi ? `कुल ${filteredSchemes.length} योजनाएं उपलब्ध हैं` : `Showing ${filteredSchemes.length} verified schemes`}
              </span>
              {(searchQuery || selectedCategory !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--fmy-brand-primary)',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  {isHi ? 'फ़िल्टर हटाएं' : 'Reset filters'}
                </button>
              )}
            </div>

            {/* Schemes Grid */}
            {filteredSchemes.length > 0 ? (
              <div className="fmy-scheme-files">
                {filteredSchemes.map((scheme) => (
                  <div
                    key={scheme.id}
                    className="fmy-scheme-file"
                  >
                    <div className="fmy-scheme-file-cover" aria-hidden="true">
                      <span className="fmy-scheme-file-tab" />
                      <span className="fmy-scheme-file-sheet" />
                      <span className="fmy-scheme-file-icon"><FileText size={21} /></span>
                    </div>
                    <button
                      type="button"
                      className={`fmy-scheme-file-save${savedSchemeIds.includes(scheme.id) ? ' saved' : ''}`}
                      onClick={() => handleToggleSave(scheme.id)}
                      aria-label={savedSchemeIds.includes(scheme.id) ? (isHi ? 'सहेजी गई योजना हटाएं' : 'Remove saved scheme') : (isHi ? 'योजना सहेजें' : 'Save scheme')}
                      aria-pressed={savedSchemeIds.includes(scheme.id)}
                      title={savedSchemeIds.includes(scheme.id) ? (isHi ? 'सहेजी गई' : 'Saved') : (isHi ? 'योजना सहेजें' : 'Save scheme')}
                    >
                      <Bookmark size={15} fill={savedSchemeIds.includes(scheme.id) ? 'currentColor' : 'none'} />
                    </button>
                    <div className="fmy-scheme-file-content">
                      <span className="fmy-scheme-file-category">
                        {isHi ? scheme.categoryHi : scheme.category}
                      </span>
                      <h3>{isHi ? scheme.nameHi : scheme.name}</h3>
                    </div>
                    <div className="fmy-scheme-file-actions">
                      <button
                        type="button"
                        className="fmy-scheme-file-details"
                        onClick={() => setSelectedSchemeForModal(scheme)}
                      >
                        {isHi ? 'विवरण देखें' : 'View details'} <ArrowRight size={14} />
                      </button>
                      <a
                        href={scheme.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fmy-scheme-file-official"
                        aria-label={isHi ? 'आधिकारिक योजना पोर्टल खोलें' : 'Open official scheme portal'}
                        title="Open official .gov.in portal"
                      >
                        <ExternalLink size={15} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                  border: '1px solid var(--fmy-border-default)',
                  borderRadius: 12,
                  padding: '2.5rem',
                  textAlign: 'center',
                }}
              >
                <Search size={32} color="var(--fmy-text-subtle)" style={{ margin: '0 auto 0.75rem auto' }} />
                <strong style={{ fontSize: '1.05rem', display: 'block', color: isDarkMode ? '#F8FAFC' : '#202421' }}>
                  {isHi ? 'कोई योजना नहीं मिली' : 'No schemes match your search'}
                </strong>
                <p style={{ fontSize: '0.85rem', color: 'var(--fmy-text-secondary)', margin: '4px 0 1rem 0' }}>
                  {isHi ? 'कृपया अलग कीवर्ड या श्रेणी चुनकर पुनः प्रयास करें।' : 'Try adjusting your search keywords or resetting category filters.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  style={{
                    background: 'var(--fmy-brand-primary)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 8,
                    padding: '0.5rem 1rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {isHi ? 'सभी योजनाएं दिखाएं' : 'View all schemes'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: MATCH (ELIGIBILITY CHECKING ENGINE) */}
        {/* ============================================================== */}
        {currentTab === 'match' && (
          <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <h1
                style={{
                  fontFamily: 'var(--fmy-font-family-display)',
                  fontSize: '1.6rem',
                  fontWeight: 800,
                  margin: 0,
                  color: isDarkMode ? '#F8FAFC' : '#202421',
                }}
              >
                {t.match}
              </h1>
              <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                {t.checkEligibilityDesc}
              </p>
            </div>

            {!isEligibilityComplete ? (
              /* Guided 5-Step Questionnaire */
              <div
                style={{
                  background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                  border: '1px solid var(--fmy-border-default)',
                  borderRadius: 16,
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                }}
              >
                {/* Progress Bar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6 }}>
                    <span style={{ color: 'var(--fmy-brand-primary)' }}>
                      Step {eligibilityStep} of 5
                    </span>
                    <span style={{ color: 'var(--fmy-text-muted)' }}>
                      {Math.round((eligibilityStep / 5) * 100)}% Complete
                    </span>
                  </div>
                  <div style={{ height: 6, background: 'var(--fmy-border-default)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${(eligibilityStep / 5) * 100}%`,
                        background: 'var(--fmy-brand-primary)',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Step 1: State */}
                {eligibilityStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h3 style={{ fontFamily: 'var(--fmy-font-family-display)', fontSize: '1.15rem', margin: 0 }}>
                      {isHi ? '1. अपने निवास का राज्य चुनें:' : '1. Select your State of Residence:'}
                    </h3>
                    <select
                      value={eligibilityAnswers.state}
                      onChange={(e) => setEligibilityAnswers({ ...eligibilityAnswers, state: e.target.value })}
                      style={{
                        padding: '0.65rem',
                        borderRadius: 8,
                        border: '1px solid var(--fmy-border-default)',
                        fontSize: '0.9rem',
                        background: isDarkMode ? '#161426' : '#FFFFFF',
                        color: 'inherit',
                      }}
                    >
                      {INDIAN_STATES.slice(1).map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Step 2: Age */}
                {eligibilityStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h3 style={{ fontFamily: 'var(--fmy-font-family-display)', fontSize: '1.15rem', margin: 0 }}>
                      {isHi ? '2. आपकी आयु क्या है?' : '2. What is your Age?'}
                    </h3>
                    <input
                      type="number"
                      min={14}
                      max={110}
                      value={eligibilityAnswers.age}
                      onChange={(e) =>
                        setEligibilityAnswers({ ...eligibilityAnswers, age: parseInt(e.target.value) || 18 })
                      }
                      style={{
                        padding: '0.65rem',
                        borderRadius: 8,
                        border: '1px solid var(--fmy-border-default)',
                        fontSize: '0.9rem',
                        background: isDarkMode ? '#161426' : '#FFFFFF',
                        color: 'inherit',
                      }}
                    />
                    <span style={{ fontSize: '0.78rem', color: 'var(--fmy-text-muted)' }}>
                      {isHi ? 'आयु सीमा कुछ विशेष पेंशन या छात्रवृत्ति योजनाओं हेतु आवश्यक है।' : 'Required for youth, worker, or senior citizen pension qualification.'}
                    </span>
                  </div>
                )}

                {/* Step 3: Income */}
                {eligibilityStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h3 style={{ fontFamily: 'var(--fmy-font-family-display)', fontSize: '1.15rem', margin: 0 }}>
                      {isHi ? '3. वार्षिक पारिवारिक आय का दायरा:' : '3. Annual Household Income Bracket:'}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[
                        { id: 'below_1l', label: isHi ? '₹1,00,000 से कम' : 'Below ₹1,00,000' },
                        { id: '1l_2.5l', label: isHi ? '₹1,00,000 से ₹2,50,000' : '₹1,00,000 - ₹2,50,000' },
                        { id: '2.5l_5l', label: isHi ? '₹2,50,000 से ₹5,00,000' : '₹2,50,000 - ₹5,00,000' },
                        { id: 'above_5l', label: isHi ? '₹5,00,000 से अधिक' : 'Above ₹5,00,000' },
                      ].map((b) => (
                        <label
                          key={b.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--fmy-border-default)',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            background:
                              eligibilityAnswers.incomeBracket === b.id
                                ? 'var(--fmy-brand-primary-light)'
                                : 'transparent',
                          }}
                        >
                          <input
                            type="radio"
                            name="inc"
                            checked={eligibilityAnswers.incomeBracket === b.id}
                            onChange={() => setEligibilityAnswers({ ...eligibilityAnswers, incomeBracket: b.id })}
                          />
                          <span>{b.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 4: Category */}
                {eligibilityStep === 4 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h3 style={{ fontFamily: 'var(--fmy-font-family-display)', fontSize: '1.15rem', margin: 0 }}>
                      {isHi ? '4. सामाजिक / राशन कार्ड श्रेणी:' : '4. Social / Household Category:'}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[
                        { id: 'general', label: isHi ? 'सामान्य (General)' : 'General' },
                        { id: 'obc', label: isHi ? 'अन्य पिछड़ा वर्ग (OBC)' : 'Other Backward Class (OBC)' },
                        { id: 'sc', label: isHi ? 'अनुसूचित जाति (SC)' : 'Scheduled Caste (SC)' },
                        { id: 'st', label: isHi ? 'अनुसूचित जनजाति (ST)' : 'Scheduled Tribe (ST)' },
                        { id: 'bpl', label: isHi ? 'बीपीएल / अंत्योदय राशन कार्ड धारक' : 'BPL / Antyodaya Ration Card Holder' },
                      ].map((c) => (
                        <label
                          key={c.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--fmy-border-default)',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            background:
                              eligibilityAnswers.category === c.id
                                ? 'var(--fmy-brand-primary-light)'
                                : 'transparent',
                          }}
                        >
                          <input
                            type="radio"
                            name="cat"
                            checked={eligibilityAnswers.category === c.id}
                            onChange={() => setEligibilityAnswers({ ...eligibilityAnswers, category: c.id })}
                          />
                          <span>{c.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 5: Occupation */}
                {eligibilityStep === 5 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <h3 style={{ fontFamily: 'var(--fmy-font-family-display)', fontSize: '1.15rem', margin: 0 }}>
                      {isHi ? '5. प्राथमिक व्यवसाय / कार्यक्षेत्र:' : '5. Primary Occupation / Activity:'}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[
                        { id: 'farmer', label: isHi ? 'किसान / कृषक' : 'Farmer / Cultivator' },
                        { id: 'small_business', label: isHi ? 'छोटा व्यापारी / कारीगर / स्वरोजगार' : 'Small Business / Shopkeeper / Artisan' },
                        { id: 'laborer', label: isHi ? 'दैनिक मजदूर / निर्माण श्रमिक' : 'Daily Wage / Construction Laborer' },
                        { id: 'salaried', label: isHi ? 'वेतनभोगी कर्मचारी' : 'Salaried Employee' },
                        { id: 'homemaker', label: isHi ? 'गृहणी' : 'Homemaker' },
                        { id: 'student', label: isHi ? 'विद्यार्थी' : 'Student' },
                      ].map((o) => (
                        <label
                          key={o.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--fmy-border-default)',
                            borderRadius: 8,
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            background:
                              eligibilityAnswers.occupation === o.id
                                ? 'var(--fmy-brand-primary-light)'
                                : 'transparent',
                          }}
                        >
                          <input
                            type="radio"
                            name="occ"
                            checked={eligibilityAnswers.occupation === o.id}
                            onChange={() => setEligibilityAnswers({ ...eligibilityAnswers, occupation: o.id })}
                          />
                          <span>{o.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Form Navigation Buttons */}
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  {eligibilityStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setEligibilityStep(eligibilityStep - 1)}
                      style={{
                        background: 'var(--fmy-surface-sunken)',
                        border: '1px solid var(--fmy-border-default)',
                        borderRadius: 8,
                        padding: '0.6rem 1.25rem',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      {isHi ? 'पिछला' : 'Previous'}
                    </button>
                  )}
                  {eligibilityStep < 5 ? (
                    <button
                      type="button"
                      onClick={() => setEligibilityStep(eligibilityStep + 1)}
                      style={{
                        background: 'var(--fmy-brand-primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '0.6rem 1.25rem',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        marginLeft: 'auto',
                      }}
                    >
                      {isHi ? 'अगला' : 'Next'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleCalculateEligibility}
                      style={{
                        background: 'var(--fmy-brand-primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: 8,
                        padding: '0.6rem 1.5rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginLeft: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span>{isHi ? 'पात्र योजनाएं खोजें' : 'Match My Schemes'}</span>
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Results View */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div
                  style={{
                    background: '#E8F5EF',
                    border: '1px solid #B7E3CD',
                    padding: '1.25rem',
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                  }}
                >
                  <CheckCircle2 size={28} color="#16845B" style={{ flexShrink: 0 }} />
                  <div>
                    <strong style={{ fontSize: '1.1rem', color: '#16845B', display: 'block' }}>
                      {isHi
                        ? `आपकी प्रोफ़ाइल के लिए ${matchedSchemes.length} योजनाएं पात्र पाई गईं!`
                        : `Matched ${matchedSchemes.length} Welfare Schemes for Your Household!`}
                    </strong>
                    <span style={{ fontSize: '0.825rem', color: '#16845B' }}>
                      {isHi
                        ? `(आयु: ${eligibilityAnswers.age}, राज्य: ${eligibilityAnswers.state}, व्यवसाय: ${eligibilityAnswers.occupation})`
                        : `Evaluated against age ${eligibilityAnswers.age}, income bracket, and occupation.`}
                    </span>
                  </div>
                </div>

                {/* Matched Scheme Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {matchedSchemes.map(({ scheme, reason }) => (
                    <div
                      key={scheme.id}
                      style={{
                        background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                        border: '1px solid var(--fmy-border-default)',
                        borderRadius: 12,
                        padding: '1.25rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 240 }}>
                        <span
                          style={{
                            background: 'var(--fmy-brand-primary-light)',
                            color: 'var(--fmy-brand-primary)',
                            padding: '2px 8px',
                            borderRadius: 4,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {isHi ? scheme.categoryHi : scheme.category}
                        </span>
                        <h4
                          style={{
                            fontFamily: 'var(--fmy-font-family-display)',
                            fontSize: '1.05rem',
                            fontWeight: 700,
                            margin: '4px 0',
                            color: isDarkMode ? '#F8FAFC' : '#202421',
                          }}
                        >
                          {isHi ? scheme.nameHi : scheme.name}
                        </h4>
                        <span style={{ fontSize: '0.8rem', color: '#16845B', fontWeight: 600, display: 'block' }}>
                          ✓ {reason}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedSchemeForModal(scheme)}
                          style={{
                            background: 'var(--fmy-brand-primary)',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: 8,
                            padding: '0.5rem 1rem',
                            fontSize: '0.825rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {t.viewDetails}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsEligibilityComplete(false);
                    setEligibilityStep(1);
                  }}
                  style={{
                    background: 'var(--fmy-surface-sunken)',
                    border: '1px solid var(--fmy-border-default)',
                    borderRadius: 8,
                    padding: '0.65rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  {isHi ? 'पुनः पात्रता जांचें' : 'Retake Eligibility Evaluation'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: TRUSTSCAN (SCHEME & LINK FACT-CHECKER) */}
        {/* ============================================================== */}
        {currentTab === 'trust-scan' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrustScanIcon size={26} color="#16845B" />
                <h1
                  style={{
                    fontFamily: 'var(--fmy-font-family-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    margin: 0,
                    color: isDarkMode ? '#F8FAFC' : '#202421',
                  }}
                >
                  {t.trustScan}
                </h1>
              </div>
              <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                {isHi
                  ? 'संदिग्ध योजनाओं, सोशल मीडिया संदेशों और फर्जी वेबसाइटों की आधिकारिक राजपत्र सत्यापन सेवा।'
                  : 'Public authenticity verification engine cross-referencing official .gov.in gazettes to protect citizens against phishing.'}
              </p>
            </div>

            {/* Input Bar */}
            <div
              style={{
                background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                border: '1px solid var(--fmy-border-default)',
                borderRadius: 14,
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <label style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--fmy-text-secondary)' }}>
                {isHi ? 'वेबसाइट लिंक (URL) अथवा संदेश दर्ज करें:' : 'Enter Scheme Link (URL) or Message Text to Verify:'}
              </label>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={trustScanInput}
                  onChange={(e) => setTrustScanInput(e.target.value)}
                  placeholder="https://pmkisan.gov.in or paste message text..."
                  style={{
                    flex: 1,
                    minWidth: 260,
                    padding: '0.65rem 0.85rem',
                    borderRadius: 8,
                    border: '1px solid var(--fmy-border-default)',
                    fontSize: '0.875rem',
                    background: isDarkMode ? '#161426' : '#FFFFFF',
                    color: 'inherit',
                    outline: 'none',
                  }}
                />
                <button
                  type="button"
                  disabled={isVerifying || !trustScanInput.trim()}
                  onClick={() => handleRunTrustScan()}
                  style={{
                    background: 'var(--fmy-brand-primary)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 8,
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    cursor: isVerifying ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {isVerifying ? <RefreshCw size={16} className="animate-spin" /> : <TrustScanIcon size={16} />}
                  <span>{isVerifying ? 'Checking...' : t.verifyButton}</span>
                </button>
              </div>

              {/* Sample Test Scenarios */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--fmy-text-muted)', fontWeight: 600 }}>
                  Test Scenarios:
                </span>
                {[
                  { label: 'Official Portal (.gov.in)', val: 'https://pmkisan.gov.in' },
                  { label: 'Suspicious Fee Solicitation (.org)', val: 'https://kisan-relief-bonus-online.org/apply' },
                  { label: 'Unverified Offline Circular', val: 'Circular #PRD/2026/89: Gram Panchayat Borewell Subsidy' },
                  { label: 'Confirmed Phishing Scam (.xyz)', val: 'Claim ₹10,000 Diwali bonus at free-bonus-yojna.xyz' },
                ].map((testCase) => (
                  <button
                    key={testCase.label}
                    type="button"
                    onClick={() => {
                      setTrustScanInput(testCase.val);
                      handleRunTrustScan(testCase.val);
                    }}
                    style={{
                      background: isDarkMode ? 'rgba(255,255,255,0.06)' : 'var(--fmy-surface-sunken)',
                      border: '1px solid var(--fmy-border-default)',
                      borderRadius: 6,
                      padding: '3px 8px',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                      color: 'var(--fmy-text-secondary)',
                    }}
                  >
                    {testCase.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Verification Outcome Card */}
            {activeTrustReport && (
              <div
                style={{
                  background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                  border: '1px solid var(--fmy-border-default)',
                  borderRadius: 16,
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                }}
              >
                {/* Status Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    {activeTrustReport.overallState === 'officially_confirmed' && (
                      <span style={{ background: '#E8F5EF', color: '#16845B', padding: '4px 10px', borderRadius: 999, fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <CheckCircle2 size={16} />
                        VERIFIED OFFICIAL GOVERNMENT PORTAL
                      </span>
                    )}
                    {activeTrustReport.overallState === 'suspicious_needs_verification' && (
                      <span style={{ background: '#FEF6EB', color: '#B96A16', padding: '4px 10px', borderRadius: 999, fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <AlertTriangle size={16} />
                        SUSPICIOUS — REQUIRES VERIFICATION
                      </span>
                    )}
                    {activeTrustReport.overallState === 'unable_to_verify' && (
                      <span style={{ background: '#EBF4FA', color: '#3277A8', padding: '4px 10px', borderRadius: 999, fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <HelpCircle size={16} />
                        UNABLE TO VERIFY ONLINE RECORD
                      </span>
                    )}
                    {activeTrustReport.overallState === 'confirmed_fraudulent' && (
                      <span style={{ background: '#FDECEC', color: '#C54848', padding: '4px 10px', borderRadius: 999, fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <ShieldAlert size={16} />
                        CONFIRMED FRAUDULENT / PHISHING
                      </span>
                    )}

                    <h3
                      style={{
                        fontFamily: 'var(--fmy-font-family-display)',
                        fontSize: '1.2rem',
                        fontWeight: 700,
                        margin: '8px 0 2px 0',
                        color: isDarkMode ? '#F8FAFC' : '#202421',
                        wordBreak: 'break-all',
                      }}
                    >
                      {activeTrustReport.targetQueryOrUrl}
                    </h3>
                  </div>

                  {/* Safety Score Meter */}
                  <div
                    style={{
                      background:
                        activeTrustReport.safetyScore >= 80
                          ? '#E8F5EF'
                          : activeTrustReport.safetyScore >= 50
                          ? '#FEF6EB'
                          : '#FDECEC',
                      padding: '0.5rem 1rem',
                      borderRadius: 10,
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', display: 'block', color: 'var(--fmy-text-secondary)' }}>
                      Trust Score
                    </span>
                    <strong
                      style={{
                        fontSize: '1.35rem',
                        fontFamily: 'var(--fmy-font-family-display)',
                        color:
                          activeTrustReport.safetyScore >= 80
                            ? '#16845B'
                            : activeTrustReport.safetyScore >= 50
                            ? '#B96A16'
                            : '#C54848',
                      }}
                    >
                      {activeTrustReport.safetyScore}/100
                    </strong>
                  </div>
                </div>

                {/* Plain-Language Executive Summary */}
                <div style={{ background: isDarkMode ? '#161426' : '#FAF9F6', padding: '1rem', borderRadius: 8, borderLeft: '4px solid var(--fmy-brand-primary)' }}>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--fmy-brand-primary)', display: 'block', marginBottom: 4 }}>
                    Executive Analysis:
                  </strong>
                  <p style={{ fontSize: '0.875rem', lineHeight: 1.5, margin: 0, color: isDarkMode ? '#E2E8F0' : '#334155' }}>
                    {activeTrustReport.executiveSummary}
                  </p>
                </div>

                {/* Evidence Findings */}
                {activeTrustReport.evidence.length > 0 && (
                  <div>
                    <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 8, color: isDarkMode ? '#F8FAFC' : '#202421' }}>
                      Verification Evidence:
                    </strong>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {activeTrustReport.evidence.map((ev) => (
                        <div
                          key={ev.id}
                          style={{
                            background: isDarkMode ? 'rgba(255,255,255,0.03)' : '#FFFFFF',
                            border: '1px solid var(--fmy-border-default)',
                            borderRadius: 8,
                            padding: '0.75rem',
                            display: 'flex',
                            gap: '0.75rem',
                          }}
                        >
                          {ev.isPositive ? (
                            <CheckCircle2 size={18} color="#16845B" style={{ flexShrink: 0, marginTop: 2 }} />
                          ) : (
                            <AlertTriangle size={18} color="#C54848" style={{ flexShrink: 0, marginTop: 2 }} />
                          )}
                          <div>
                            <strong style={{ fontSize: '0.85rem', color: isDarkMode ? '#F8FAFC' : '#202421', display: 'block' }}>
                              {ev.findingTitle}
                            </strong>
                            <p style={{ fontSize: '0.8rem', color: 'var(--fmy-text-secondary)', margin: '2px 0 0 0', lineHeight: 1.4 }}>
                              {ev.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Safe Next Steps */}
                {activeTrustReport.safeNextSteps.length > 0 && (
                  <div>
                    <strong style={{ fontSize: '0.9rem', display: 'block', marginBottom: 8, color: '#16845B' }}>
                      Recommended Safe Next Steps:
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem', color: isDarkMode ? '#E2E8F0' : '#334155' }}>
                      {activeTrustReport.safeNextSteps.map((step, idx) => (
                        <li key={idx} style={{ marginBottom: 6 }}>
                          <span>{step.guidanceText}</span>
                          {step.officialDestinationUrl && (
                            <a
                              href={step.officialDestinationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--fmy-brand-primary)', marginLeft: 6, fontWeight: 600 }}
                            >
                              Visit Official Portal ↗
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Official Sources Checked */}
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', borderTop: '1px solid var(--fmy-border-default)', paddingTop: '0.85rem' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--fmy-text-muted)' }}>
                    Authoritative Citations:
                  </span>
                  {activeTrustReport.officialSources.map((src) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        background: 'var(--fmy-surface-sunken)',
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: '0.72rem',
                        color: 'var(--fmy-brand-primary)',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <span>{src}</span>
                      <ExternalLink size={10} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 5: PULSE (SCHEME UPDATES & POLICY MONITORING) */}
        {/* ============================================================== */}
        {currentTab === 'pulse' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={24} color="var(--fmy-brand-primary)" />
                <h1
                  style={{
                    fontFamily: 'var(--fmy-font-family-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    margin: 0,
                    color: isDarkMode ? '#F8FAFC' : '#202421',
                  }}
                >
                  {t.pulse}
                </h1>
              </div>
              <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                {isHi
                  ? 'आधिकारिक मंत्रालयों के ई-राजपत्र से सीधे प्राप्त योजना संशोधन, समय-सीमा विस्तार एवं नीतिगत बदलाव।'
                  : 'Real-time policy amendments, deadline extensions, and portal revisions cross-referenced from official ministry releases.'}
              </p>
            </div>

            {/* Live Monitoring Notice */}
            <div
              style={{
                background: '#EBF4FA',
                border: '1px solid #BCE0F5',
                padding: '0.75rem 1rem',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.825rem',
                color: '#3277A8',
              }}
            >
              <Info size={18} style={{ flexShrink: 0 }} />
              <span>
                Demonstration feed. Background monitoring simulates real-time sync with National Press Information Bureau (PIB) and e-Gazette registries.
              </span>
            </div>

            {/* Pulse Update Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {MOCK_PULSE_UPDATES.map((update) => (
                <div
                  key={update.id}
                  style={{
                    background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                    border: '1px solid var(--fmy-border-default)',
                    borderRadius: 12,
                    padding: '1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span
                      style={{
                        background:
                          update.impactLevel === 'high'
                            ? '#FEF6EB'
                            : '#EBF4FA',
                        color:
                          update.impactLevel === 'high'
                            ? '#B96A16'
                            : '#3277A8',
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                      }}
                    >
                      {update.changeType.replace('_', ' ')} • {update.impactLevel} Impact
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--fmy-text-muted)' }}>
                      Effective: {new Date(update.effectiveDate).toLocaleDateString()}
                    </span>
                  </div>

                  <h3
                    style={{
                      fontFamily: 'var(--fmy-font-family-display)',
                      fontSize: '1.15rem',
                      fontWeight: 700,
                      margin: 0,
                      color: isDarkMode ? '#F8FAFC' : '#202421',
                    }}
                  >
                    {update.headline}
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--fmy-brand-primary)', fontWeight: 600 }}>
                    {update.schemeTitle}
                  </span>

                  <p style={{ fontSize: '0.85rem', color: 'var(--fmy-text-secondary)', lineHeight: 1.45, margin: 0 }}>
                    {update.changeSummary}
                  </p>

                  {/* Diff Before vs After */}
                  {update.detailedDiff && (
                    <div
                      style={{
                        background: isDarkMode ? '#161426' : '#FAF9F6',
                        border: '1px solid var(--fmy-border-default)',
                        borderRadius: 8,
                        padding: '0.75rem',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '0.75rem',
                        fontSize: '0.8rem',
                      }}
                    >
                      {update.detailedDiff.map((d, i) => (
                        <div key={i}>
                          <span style={{ color: 'var(--fmy-text-muted)', display: 'block', fontSize: '0.72rem' }}>
                            {d.fieldChanged}
                          </span>
                          <span style={{ color: '#C54848', textDecoration: 'line-through', marginRight: 8 }}>
                            {d.previousValue}
                          </span>
                          <span style={{ color: '#16845B', fontWeight: 700 }}>
                            → {d.newValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--fmy-text-subtle)' }}>
                      {update.officialGazetteRef || 'PIB Press Release verified'}
                    </span>
                    <a
                      href={update.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--fmy-brand-primary)',
                        fontWeight: 600,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span>Read Ministry Circular</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 6: VAULT (DOCUMENT MANAGEMENT & CHECKLIST) */}
        {/* ============================================================== */}
        {currentTab === 'vault' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={24} color="#2563EB" />
                <h1
                  style={{
                    fontFamily: 'var(--fmy-font-family-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    margin: 0,
                    color: isDarkMode ? '#F8FAFC' : '#202421',
                  }}
                >
                  {t.vault}
                </h1>
              </div>
              <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                {isHi
                  ? 'सरकारी योजनाओं हेतु आवश्यक दस्तावेज़ चेकलिस्ट एवं सुरक्षित स्थानीय प्रबंधन।'
                  : 'Track document readiness for welfare schemes. Processed locally in your session with zero cloud leakage.'}
              </p>
            </div>

            {/* Privacy Shield Banner */}
            <div
              style={{
                background: isDarkMode ? '#1E1B3A' : '#FFFFFF',
                border: '1px solid var(--fmy-border-default)',
                borderRadius: 12,
                padding: '1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
              }}
            >
              <Lock size={22} color="#16845B" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ fontSize: '0.88rem', display: 'block', color: isDarkMode ? '#F8FAFC' : '#202421' }}>
                  Privacy & Data Security Notice
                </strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--fmy-text-secondary)', lineHeight: 1.4 }}>
                  Files uploaded are held purely in local runtime state and never written to browser local storage. Extraction does not constitute legal certification.
                </span>
              </div>
            </div>

            {/* File Upload Zone */}
            <div className="fmy-upload-card">
              <DocumentUploadZone
                onFilesSelected={(files) => {
                  const file = files[0];
                  if (!file) return;
                  const newDoc = {
                    id: `doc-${Date.now()}`,
                    name: file.name,
                    size: `${(file.size / 1024).toFixed(0)} KB`,
                    status: 'Verified' as const,
                    schemeTarget: 'Central Schemes',
                  };
                  setUploadedDocuments((documents) => [newDoc, ...documents]);
                  setUploadSuccessToast(`Uploaded & matched "${file.name}" successfully!`);
                  setTimeout(() => setUploadSuccessToast(null), 3500);
                }}
                label="Upload Document for Scheme Verification"
                description="PDF, JPG, or PNG • Aadhaar, Khasra, income certificate, or ration card"
                icon={<UploadCloud size={26} />}
              />
              {uploadSuccessToast && (
                <span style={{ color: '#16845B', fontSize: '0.8rem', fontWeight: 600 }}>
                  ✓ {uploadSuccessToast}
                </span>
              )}
            </div>

            {/* Document Checklist Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.95rem', color: isDarkMode ? '#F8FAFC' : '#202421' }}>
                  Managed Documents ({uploadedDocuments.length})
                </strong>
                <span style={{ fontSize: '0.8rem', color: '#16845B', fontWeight: 600 }}>
                  Ready for 4 of 5 popular schemes
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {uploadedDocuments.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    name={doc.name}
                    detail={`${doc.size} • Linked to ${doc.schemeTarget}`}
                    status={<DocumentStatus status={doc.status === 'Verified' ? 'verified' : 'processing'} message={doc.status} />}
                    onRemove={() => setUploadedDocuments((documents) => documents.filter((item) => item.id !== doc.id))}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 7: SIGNALS (NOTIFICATION CENTER) */}
        {/* ============================================================== */}
        {currentTab === 'signals' && (
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Bell size={24} color="#C54848" />
                  <h1
                    style={{
                      fontFamily: 'var(--fmy-font-family-display)',
                      fontSize: '1.6rem',
                      fontWeight: 800,
                      margin: 0,
                      color: isDarkMode ? '#F8FAFC' : '#202421',
                    }}
                  >
                    {t.signals}
                  </h1>
                </div>
                <p style={{ color: 'var(--fmy-text-secondary)', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
                  {isHi
                    ? 'आवेदन स्थिति अपडेट, महत्वपूर्ण समय-सीमाएं और सुरक्षा परामर्श।'
                    : 'Time-sensitive reminders, disbursement milestones, and security advisories.'}
                </p>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
                  }}
                  style={{
                    background: 'none',
                    border: '1px solid var(--fmy-border-default)',
                    borderRadius: 8,
                    padding: '0.4rem 0.85rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: 'var(--fmy-brand-primary)',
                  }}
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Signals Filter Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setSignalsFilter('all')}
                style={{
                  background: signalsFilter === 'all' ? 'var(--fmy-brand-primary)' : isDarkMode ? '#1E1B3A' : '#FFFFFF',
                  color: signalsFilter === 'all' ? '#FFFFFF' : 'var(--fmy-text-secondary)',
                  border: '1px solid var(--fmy-border-default)',
                  borderRadius: 999,
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setSignalsFilter('unread')}
                style={{
                  background: signalsFilter === 'unread' ? 'var(--fmy-brand-primary)' : isDarkMode ? '#1E1B3A' : '#FFFFFF',
                  color: signalsFilter === 'unread' ? '#FFFFFF' : 'var(--fmy-text-secondary)',
                  border: '1px solid var(--fmy-border-default)',
                  borderRadius: 999,
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {/* Notifications List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(signalsFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications).map((sig) => (
                <NotificationCard
                  key={sig.id}
                  title={sig.title}
                  description={sig.message}
                  date={new Date(sig.createdAt).toLocaleDateString()}
                  unread={!sig.isRead}
                  action={
                    <div className="fmy-signal-actions">
                      <Badge tone={sig.priority === 'critical' ? 'danger' : sig.priority === 'high' ? 'warning' : 'default'}>
                        {sig.category.replace('_', ' ')}
                      </Badge>
                      {sig.actionLabel && (
                        <Button
                          variant="secondary"
                          type="button"
                          onClick={() => {
                            if (sig.actionTargetUri?.includes('pulse')) setCurrentTab('pulse');
                            else if (sig.actionTargetUri?.includes('trust')) setCurrentTab('trust-scan');
                            else if (sig.actionTargetUri?.includes('track')) setCurrentTab('track');
                            else setCurrentTab('discover');
                          }}
                        >
                          {sig.actionLabel} →
                        </Button>
                      )}
                      <Button
                        variant="tertiary"
                        type="button"
                        onClick={() => setNotifications((current) => current.map((n) => n.id === sig.id ? { ...n, isRead: !n.isRead } : n))}
                      >
                        {sig.isRead ? 'Mark unread' : 'Mark read'}
                      </Button>
                    </div>
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 8: TRACK (APPLICATION STATUS PIPELINE) */}
        {/* ============================================================== */}
        {currentTab === 'track' && (
          <div className="fmy-track-screen">
            <header className="fmy-track-heading">
              <div className="fmy-track-heading-title">
                <Route size={24} color="var(--fmy-brand-primary)" />
                <h1>{t.track}</h1>
              </div>
              <p>
                {isHi
                  ? 'आवेदन जमा करने से लाभ मिलने तक की प्रगति देखें।'
                  : 'Follow your application from submission to benefit.'}
              </p>
            </header>

            {MOCK_APPLICATIONS.length > 1 && (
              <Select
                className="fmy-track-application-select"
                label={isHi ? 'ट्रैक करने के लिए आवेदन चुनें' : 'Choose an application to track'}
                value={trackedApplication?.id ?? ''}
                onChange={(event) => setTrackedApplicationId(event.target.value)}
                options={MOCK_APPLICATIONS.map((application) => ({ value: application.id, label: application.schemeTitle }))}
              />
            )}

            {/* Receipt-style status summary with the full application timeline below. */}
            {trackedApplication && (
              <section className="fmy-track-receipt" aria-label="Application status overview">
                <div className="fmy-track-printer" aria-hidden="true"><span /></div>
                <div className="fmy-track-paper">
                  <div className="fmy-track-paper-head">
                    <span className="fmy-track-kicker">{isHi ? 'आवेदन स्थिति' : 'Application status'}</span>
                    <span className="fmy-track-status">{trackedApplication.statusLabel}</span>
                  </div>

                  <h2>{trackedApplication.schemeTitle}</h2>

                  <div className="fmy-track-reference-grid">
                    <div>
                      <span>{isHi ? 'संदर्भ आईडी' : 'Reference ID'}</span>
                      <strong>{trackedApplication.officialReferenceNumber || (isHi ? 'अभी उपलब्ध नहीं' : 'Not assigned')}</strong>
                    </div>
                    <div>
                      <span>{isHi ? 'जमा किया' : 'Applied'}</span>
                      <strong>{new Date(trackedApplication.appliedAt || trackedApplication.createdAt).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                    </div>
                  </div>

                  <span className="fmy-track-synced">
                    {isHi ? 'अंतिम अपडेट' : 'Last updated'} · {new Date(trackedApplication.lastStatusSyncAt).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>

                  <p className="fmy-track-status-description">{trackedApplication.statusDescription}</p>

                  <div className="fmy-track-progress-heading">
                    <h3>{isHi ? 'आवेदन की प्रगति' : 'Application progress'}</h3>
                    <span>{trackedApplication.timeline.length} {isHi ? 'चरण' : 'steps'}</span>
                  </div>

                  <ol className="fmy-track-stepper" aria-label="Application milestone progress">
                    {trackedApplication.timeline.map((step, index) => (
                      <li
                        key={step.stepId}
                        className={`fmy-track-stepper-item fmy-track-stepper-item--${step.status}`}
                        aria-label={`${step.title}: ${step.status.replace('_', ' ')}`}
                      >
                        <span>{step.status === 'completed' ? '✓' : step.stepNumber}</span>
                        {index < trackedApplication.timeline.length - 1 && <i aria-hidden="true" />}
                      </li>
                    ))}
                  </ol>

                  <div className="fmy-track-timeline-heading">
                    <h3>{isHi ? 'विस्तृत समयरेखा' : 'Detailed timeline'}</h3>
                  </div>

                  <ol className="fmy-track-timeline">
                    {trackedApplication.timeline.map((step) => {
                      const isComplete = step.status === 'completed';
                      const isInProgress = step.status === 'in_progress';
                      const stageDate = step.completedAt || step.startedAt;
                      const stageStatus = isComplete
                        ? (isHi ? 'पूर्ण' : 'Completed')
                        : isInProgress
                          ? (isHi ? 'जारी' : 'In progress')
                          : step.status === 'blocked'
                            ? (isHi ? 'कार्रवाई आवश्यक' : 'Action needed')
                            : step.status === 'skipped'
                              ? (isHi ? 'छोड़ा गया' : 'Skipped')
                              : (isHi ? 'आगामी' : 'Upcoming');

                      return (
                        <li key={step.stepId} className={`fmy-track-stage-row fmy-track-stage-row--${step.status}`}>
                          <span className="fmy-track-stage-mark" aria-hidden="true">{isComplete ? '✓' : step.stepNumber}</span>
                          <div className="fmy-track-stage-body">
                            <div className="fmy-track-stage-head">
                              <strong>{step.title}</strong>
                              <span>{stageStatus}</span>
                            </div>
                            <p>{step.description}</p>
                            {stageDate && <time>{new Date(stageDate).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>}
                            {step.officerRemarks && <span className="fmy-track-officer-note">{isHi ? 'नोट:' : 'Officer note:'} {step.officerRemarks}</span>}
                            {step.actionRequiredByCitizen && <span className="fmy-track-citizen-action">{isHi ? 'अगला कदम:' : 'Next step:'} {step.actionRequiredByCitizen}</span>}
                          </div>
                        </li>
                      );
                    })}
                  </ol>

                  <div className="fmy-track-actions">
                    {trackedApplication.officialTrackingUrl && (
                      <a href={trackedApplication.officialTrackingUrl} target="_blank" rel="noopener noreferrer" className="fmy-track-official-link">
                        {isHi ? 'आधिकारिक स्थिति देखें' : 'Official status'} <ExternalLink size={15} />
                      </a>
                    )}
                    {trackedApplication.helplinePhone && (
                      <a href={`tel:${trackedApplication.helplinePhone}`} className="fmy-track-helpline">
                        {isHi ? 'हेल्पलाइन' : 'Helpline'} {trackedApplication.helplinePhone}
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 9: YOU (CITIZEN PROFILE & PREFERENCES) */}
        {/* ============================================================== */}
        {currentTab === 'you' && (
          <div className="fmy-profile-screen">
            <header className="fmy-profile-heading">
              <div>
                <span className="fmy-profile-overline">FIND MY YOJNA</span>
                <h1>{isHi ? 'मेरी प्रोफ़ाइल' : 'My profile'}</h1>
              </div>
              <span className="fmy-profile-account-label"><User size={15} /> {isHi ? 'नागरिक खाता' : 'Citizen account'}</span>
            </header>

            <section className="fmy-profile-hero">
              <span className="fmy-profile-avatar" aria-hidden="true">
                {userName.trim().slice(0, 1).toUpperCase() || 'R'}
              </span>
              <div className="fmy-profile-identity">
                <span>{isHi ? 'नागरिक प्रोफ़ाइल' : 'Citizen profile'}</span>
                <h2>{userName || (isHi ? 'नागरिक' : 'Citizen')}</h2>
                <p>{userDistrict || '—'} · {userState}</p>
              </div>
            </section>

            <Tabs
              label={isHi ? 'प्रोफ़ाइल अनुभाग' : 'Profile sections'}
              value={profileSection}
              onChange={(value) => setProfileSection(value === 'preferences' ? 'preferences' : 'account')}
              items={[
                {
                  id: 'account',
                  label: isHi ? 'खाता विवरण' : 'Account details',
                  content: (
                    <section className="fmy-profile-panel">
                      <div className="fmy-profile-panel-heading">
                        <div>
                          <h2>{isHi ? 'नागरिक विवरण' : 'Citizen details'}</h2>
                          <p>{isHi ? 'योजना सुझावों के लिए उपयोग की जाने वाली जानकारी' : 'Used to tailor your scheme matches'}</p>
                        </div>
                      </div>

                      <label className="fmy-profile-field">
                        <span>{isHi ? 'नागरिक का नाम' : 'Citizen name'}</span>
                        <input
                          className="hs-control fmy-profile-control"
                          type="text"
                          autoComplete="name"
                          value={userName}
                          onChange={(event) => setUserName(event.target.value)}
                        />
                      </label>

                      {loginEmail && (
                        <label className="fmy-profile-field">
                          <span>Email</span>
                          <input className="hs-control fmy-profile-control" type="email" autoComplete="email" value={loginEmail} readOnly />
                        </label>
                      )}

                      <div className="fmy-profile-fields-grid">
                        <Select
                          className="fmy-profile-control"
                          label={isHi ? 'राज्य' : 'State'}
                          value={userState}
                          onChange={(event) => setUserState(event.target.value)}
                          options={INDIAN_STATES.slice(1).map((state) => ({ value: state, label: state }))}
                        />
                        <label className="fmy-profile-field">
                          <span>{isHi ? 'ज़िला' : 'District'}</span>
                          <input
                            className="hs-control fmy-profile-control"
                            type="text"
                            value={userDistrict}
                            onChange={(event) => setUserDistrict(event.target.value)}
                          />
                        </label>
                      </div>

                      <Select
                        className="fmy-profile-control"
                        label={isHi ? 'सामाजिक / पारिवारिक श्रेणी' : 'Social / household category'}
                        value={userCategory}
                        onChange={(event) => setUserCategory(event.target.value)}
                        options={[
                          { value: 'General', label: isHi ? 'सामान्य' : 'General' },
                          { value: 'OBC', label: isHi ? 'अन्य पिछड़ा वर्ग (OBC)' : 'Other Backward Class (OBC)' },
                          { value: 'SC', label: isHi ? 'अनुसूचित जाति (SC)' : 'Scheduled Caste (SC)' },
                          { value: 'ST', label: isHi ? 'अनुसूचित जनजाति (ST)' : 'Scheduled Tribe (ST)' },
                          { value: 'BPL', label: isHi ? 'बीपीएल / राशन कार्ड धारक' : 'BPL / Ration Card Holder' },
                          { value: 'Prefer not to say', label: isHi ? 'न बताना पसंद करेंगे' : 'Prefer not to say' },
                        ]}
                      />
                    </section>
                  ),
                },
                {
                  id: 'preferences',
                  label: isHi ? 'प्राथमिकताएं' : 'Preferences',
                  content: (
                    <div className="fmy-profile-preferences">
                      <section className="fmy-profile-panel">
                        <div className="fmy-profile-panel-heading">
                          <div>
                            <h2>{isHi ? 'ऐप प्राथमिकताएं' : 'App preferences'}</h2>
                            <p>{isHi ? 'ऐप की भाषा चुनें' : 'Choose your app language'}</p>
                          </div>
                        </div>

                        <div className="fmy-profile-setting-row">
                          <span className="fmy-profile-setting-icon"><span aria-hidden="true">अ</span></span>
                          <div className="fmy-profile-setting-copy">
                            <strong>{t.language}</strong>
                            <small>{isHi ? 'पूरे ऐप में दिखाई जाने वाली भाषा' : 'Language used across the app'}</small>
                          </div>
                          <div className="fmy-profile-language" role="group" aria-label={t.language}>
                            <button type="button" aria-pressed={!isHi} className={!isHi ? 'active' : ''} onClick={() => setSelectedLanguage('en')}>EN</button>
                            <button type="button" aria-pressed={isHi} className={isHi ? 'active' : ''} onClick={() => setSelectedLanguage('hi')}>हिंदी</button>
                          </div>
                        </div>

                      </section>

                      <section className="fmy-profile-panel">
                        <div className="fmy-profile-panel-heading">
                          <div>
                            <h2>{isHi ? 'आपकी सेवाएं' : 'Your services'}</h2>
                            <p>{isHi ? 'दस्तावेज़ और सहेजी गई योजनाएं' : 'Documents and saved schemes'}</p>
                          </div>
                        </div>

                        <button type="button" className="fmy-profile-setting-row fmy-profile-setting-button" onClick={() => setCurrentTab('vault')}>
                          <span className="fmy-profile-setting-icon"><FileText size={17} /></span>
                          <span className="fmy-profile-setting-copy">
                            <strong>{isHi ? 'दस्तावेज़ वॉल्ट' : 'Document vault'}</strong>
                            <small>{verifiedDocumentCount} {isHi ? 'तैयार दस्तावेज़' : 'documents ready'} · {uploadedDocuments.length} {isHi ? 'कुल' : 'total'}</small>
                          </span>
                          <ArrowRight size={17} className="fmy-profile-chevron" />
                        </button>

                        <div className="fmy-profile-saved-heading">
                          <div>
                            <h3>{isHi ? 'सहेजी गई योजनाएं' : 'Saved schemes'}</h3>
                            <p>{isHi ? 'बाद में देखने के लिए सहेजी गईं' : 'Saved to revisit later'}</p>
                          </div>
                          <span>{savedSchemeIds.length}</span>
                        </div>
                        <div className="fmy-profile-saved-list">
                          {REAL_SCHEMES.filter((scheme) => savedSchemeIds.includes(scheme.id)).map((scheme) => (
                            <div key={scheme.id} className="fmy-profile-saved-row">
                              <span className="fmy-profile-setting-icon"><Bookmark size={16} /></span>
                              <strong>{isHi ? scheme.nameHi : scheme.name}</strong>
                              <button type="button" onClick={() => handleToggleSave(scheme.id)}>
                                {isHi ? 'हटाएं' : 'Remove'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </section>

                      <section className="fmy-profile-panel fmy-profile-privacy">
                        <div className="fmy-profile-setting-row">
                          <span className="fmy-profile-setting-icon"><ShieldCheck size={17} /></span>
                          <div className="fmy-profile-setting-copy">
                            <strong>{isHi ? 'सत्र गोपनीयता रीसेट' : 'Session privacy reset'}</strong>
                            <small>{isHi ? 'अस्थायी फ़ॉर्म और अपलोड की गई फ़ाइलें हटाएं' : 'Clear temporary forms and uploaded files'}</small>
                          </div>
                          <button
                            type="button"
                            className="fmy-profile-clear-button"
                            onClick={() => {
                              setUploadedDocuments([]);
                              setSavedSchemeIds([]);
                              setEligibilityStep(1);
                              setIsEligibilityComplete(false);
                              alert('Session cache cleared successfully.');
                            }}
                          >
                            {isHi ? 'साफ़ करें' : 'Clear'}
                          </button>
                        </div>
                      </section>
                    </div>
                  ),
                },
              ]}
            />
            <button
              type="button"
              className="fmy-profile-logout"
              onClick={() => {
                setCurrentTab('home');
                setHasEnteredApp(false);
                setAuthMode('login');
                setLoginEmail('');
                setLoginPassword('');
                setShowLoginPassword(false);
                setLoginNotice('');
                setSignupName('');
                setSignupCode('');
                setSetupState('');
                setSetupDistrict('');
                setSetupAge('');
                setSetupOccupation('');
                setSetupIncome('');
                setSetupCategory('');
                setUserName('Rahul');
                setUserState('Maharashtra');
                setUserDistrict('Pune');
                setUserCategory('OBC');
                setEligibilityAnswers({ state: 'Maharashtra', age: 34, incomeBracket: '1l_2.5l', category: 'obc', occupation: 'farmer' });
                setIsMobileMenuOpen(false);
              }}
            >
              <LogOut size={17} aria-hidden="true" />
              <span>{isHi ? 'लॉग आउट' : 'Log out'}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}      </main>

      {/* ================================================================== */}
      {/* 3. MOBILE BOTTOM STICKY NAVIGATION BAR */}
      {/* ================================================================== */}
      <nav
        className="fmy-mobile-bottom-nav"
        aria-label={isHi ? 'Navigazione principale' : 'Main navigation'}
      >
        {[
          { id: 'home', label: t.home, icon: HomeIcon },
          { id: 'discover', label: t.discover, icon: Compass },
          { id: 'assistant', label: isHi ? 'सहायक' : 'Ask', icon: Sparkles },
          { id: 'track', label: t.track, icon: Workflow },
          { id: 'you', label: t.you, icon: User },
        ].map((tab) => {
          const IconC = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`fmy-nav-item${isActive ? ' active' : ''}${tab.id === 'assistant' ? ' fmy-nav-item--assistant' : ''}`}
              onClick={() => setCurrentTab(tab.id as any)}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="fmy-nav-item-icon"><IconC size={19} /></span>
              <span className="fmy-nav-item-label">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {currentTab === 'chat' && (
        <section className="fmy-chat-screen">
          <header className="fmy-chat-header">
            <button type="button" className="hs-icon-button" onClick={() => setCurrentTab('assistant')} aria-label="Back to assistant">
              <ArrowLeft size={18} />
            </button>
            <AIOrb size={34} state={isNovaThinking ? 'thinking' : 'idle'} label="Nova assistant" showRing={false} />
            <div>
              <strong>Smart Chat</strong>
              <span>{isHi ? 'Find My Yojna · आधिकारिक जानकारी' : 'Find My Yojna · official guidance'}</span>
            </div>
            <button type="button" className="hs-icon-button" onClick={() => setCurrentTab('assistant')} aria-label="Open assistant home">
              <Sparkles size={17} />
            </button>
          </header>

          <div ref={chatThreadRef} className="fmy-chat-thread fmy-chat-thread--screen" aria-live="polite">
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`fmy-chat-row fmy-chat-row--${msg.sender === 'user' ? 'user' : 'assistant'}`}>
                <ChatMessage
                  role={msg.sender === 'user' ? 'user' : 'assistant'}
                  content={msg.text}
                  timestamp={msg.time}
                />
                {msg.citations && msg.citations.length > 0 && (
                  <div className="fmy-citations">
                    <span>{isHi ? 'स्रोत:' : 'Sources:'}</span>
                    {msg.citations.map((citation) => (
                      <SourceCitation key={citation} label={citation} href={`https://${citation}`} />
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isNovaThinking && (
              <div className="fmy-thinking" role="status">
                <TypingIndicator label="Nova is reviewing ministry gazettes" />
                <span>{isHi ? 'आधिकारिक जानकारी देखी जा रही है…' : 'Checking official guidance…'}</span>
              </div>
            )}
          </div>

          <div className="fmy-chat-suggestions" aria-label="Suggested questions">
            {[
              'Am I eligible for PM-KISAN?',
              'Ayushman Bharat hospital benefits',
              'How to get Mudra loan?',
              'PM Surya Ghar free solar rules',
            ].map((prompt) => (
              <SuggestedPromptCard key={prompt} prompt={prompt} onSelect={submitNovaMessage} />
            ))}
          </div>

          <ChatComposer
            value={chatInput}
            onChange={setChatInput}
            onSubmit={submitNovaMessage}
            disabled={isNovaThinking}
            placeholder={isHi ? 'योजना और पात्रता के बारे में पूछें…' : 'Ask about schemes, eligibility, or documents…'}
            submitLabel={isHi ? 'भेजें' : 'Send message'}
          />
        </section>
      )}
      {/* ================================================================== */}
      {/* 5. SCHEME DETAIL MODAL */}
      {/* ================================================================== */}
      {selectedSchemeForModal && (
        <Modal
          open={Boolean(selectedSchemeForModal)}
          onClose={closeSchemeModal}
          title={isHi ? selectedSchemeForModal.nameHi : selectedSchemeForModal.name}
          closeLabel="Close scheme details"
          className={`fmy-dialog fmy-scheme-dialog ${isDarkMode ? 'fmy-dialog--dark' : ''}`}
        >
          <div className="fmy-scheme-detail">
            <div className="fmy-scheme-meta">
              <Badge>{isHi ? selectedSchemeForModal.categoryHi : selectedSchemeForModal.category}</Badge>
              <span>{isHi ? selectedSchemeForModal.ministryHi : selectedSchemeForModal.ministry}</span>
            </div>

            <section className="fmy-benefits-panel">
              <h3>{t.benefits}</h3>
              <ul>
                {((isHi && selectedSchemeForModal.benefitsHi) ? selectedSchemeForModal.benefitsHi : selectedSchemeForModal.benefits).map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            </section>

            <section>
              <h3>{t.eligibilityCriteria}</h3>
              <ul>
                {((isHi && selectedSchemeForModal.eligibilityHi) ? selectedSchemeForModal.eligibilityHi : selectedSchemeForModal.eligibility).map((criterion, index) => (
                  <li key={index}>{criterion}</li>
                ))}
              </ul>
            </section>

            <section>
              <h3>{t.documentsRequired}</h3>
              <ul>
                {((isHi && selectedSchemeForModal.documentsHi) ? selectedSchemeForModal.documentsHi : selectedSchemeForModal.documents).map((document, index) => (
                  <li key={index}>{document}</li>
                ))}
              </ul>
            </section>

            <div className="fmy-scheme-actions">
              <a className="hs-button fmy-official-link" href={selectedSchemeForModal.officialUrl} target="_blank" rel="noopener noreferrer">
                {t.applyOfficial} <ExternalLink size={15} />
              </a>
              <Button
                variant="secondary"
                type="button"
                onClick={() => handleToggleSave(selectedSchemeForModal.id)}
              >
                <Bookmark size={16} fill={savedSchemeIds.includes(selectedSchemeForModal.id) ? 'currentColor' : 'none'} />
                {savedSchemeIds.includes(selectedSchemeForModal.id) ? t.saved : t.save}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {/* ================================================================== */}
      {/* 6. GLOBAL FOOTER */}
      {/* ================================================================== */}
      <footer
        className="fmy-global-footer"
        style={{
          borderTop: '1px solid var(--fmy-border-default)',
          background: isDarkMode ? '#161426' : '#FFFFFF',
          padding: '2.5rem 1.5rem 5rem 1.5rem',
          color: 'var(--fmy-text-secondary)',
          fontSize: '0.85rem',
        }}
      >
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2rem' }}>
            <div>
              <strong style={{ color: isDarkMode ? '#F8FAFC' : '#202421', fontSize: '1rem', display: 'block', marginBottom: 4 }}>
                {BRAND_NAME}
              </strong>
              <p style={{ margin: 0, lineHeight: 1.5, fontSize: '0.825rem' }}>
                {t.tagline} AI-assisted welfare scheme discovery and independent verification portal.
              </p>
            </div>

            <div>
              <strong style={{ color: isDarkMode ? '#F8FAFC' : '#202421', display: 'block', marginBottom: 6 }}>
                National Portals
              </strong>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4, fontSize: '0.8rem' }}>
                <li><a href="https://india.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>india.gov.in (National Portal) ↗</a></li>
                <li><a href="https://pmkisan.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>pmkisan.gov.in (PM-KISAN) ↗</a></li>
                <li><a href="https://pmjay.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>pmjay.gov.in (Ayushman Bharat) ↗</a></li>
                <li><a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>cybercrime.gov.in (Cyber Crime Reporting) ↗</a></li>
              </ul>
            </div>

            <div>
              <strong style={{ color: isDarkMode ? '#F8FAFC' : '#202421', display: 'block', marginBottom: 6 }}>
                Citizen Protection
              </strong>
              <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.45 }}>
                {t.disclaimer}
              </p>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--fmy-border-default)', paddingTop: '1rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--fmy-text-muted)' }}>
            © {new Date().getFullYear()} Find My Yojna. Designed for all Indian citizens across mobile, tablet, and desktop.
          </div>
        </div>
      </footer>
    </div>
  );
}
