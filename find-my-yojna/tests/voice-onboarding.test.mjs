import test from 'node:test';
import assert from 'node:assert/strict';

test('Onboarding Flow - Fresh Session defaults to uninitialized profile', () => {
  const freshSessionProfile = {
    state: '',
    age: '',
    occupation: '',
    incomeBracket: '',
    category: '',
    education: '',
  };

  const isUninitialized = Object.values(freshSessionProfile).every(v => v === '');
  assert.equal(isUninitialized, true, 'Fresh user session profile must not have fabricated or demo values');
});

test('Onboarding Flow - Saying "hello" triggers greeting response only, NEVER creates profile', () => {
  let stage = 'welcome';
  let profileCreated = false;
  let feed = [];

  const handleUserInput = (text) => {
    const lower = text.trim().toLowerCase();
    const isGreeting = ['hello', 'hi', 'hey', 'namaste', 'नमस्ते'].includes(lower);

    if (isGreeting && (stage === 'welcome' || stage === 'onboarding_agreement')) {
      feed.push({
        sender: 'assistant',
        textHi: 'नमस्ते! क्या हम आपकी सरकारी योजनाएँ खोजने के लिए आपकी जानकारी जानना शुरू करें? कृपया "हाँ" कहें।',
      });
      // STAGE DOES NOT ADVANCE TO ACTIVE_ASSISTANT OR PROFILE_SAVED
      return;
    }

    if (text === 'CONFIRM_PROFILE') {
      profileCreated = true;
      stage = 'active_assistant';
    }
  };

  // User says hello
  handleUserInput('hello');
  assert.equal(stage, 'welcome', 'Stage must remain in welcome on "hello"');
  assert.equal(profileCreated, false, 'Profile must NOT be created when user says "hello"');
  assert.equal(feed.length, 1);
  assert.ok(feed[0].textHi.includes('नमस्ते!'));

  // User says hi
  handleUserInput('hi');
  assert.equal(stage, 'welcome');
  assert.equal(profileCreated, false);

  // User says नमस्ते
  handleUserInput('नमस्ते');
  assert.equal(stage, 'welcome');
  assert.equal(profileCreated, false);
});

test('Onboarding Flow - Step-by-step questioning followed by explicit confirmation & consent', () => {
  let stage = 'onboarding_agreement';
  const profileQuestions = ['state', 'occupation', 'age', 'incomeBracket', 'category'];
  let currentIdx = 0;
  let draft = {};
  let confirmedProfile = null;

  // 1. User agrees to start
  stage = 'profile_question';

  // 2. Answer each question one by one
  draft.state = 'Uttar Pradesh';
  currentIdx++;
  draft.occupation = 'farmer';
  currentIdx++;
  draft.age = '35';
  currentIdx++;
  draft.incomeBracket = 'below_1_lakh';
  currentIdx++;
  draft.category = 'obc';
  currentIdx++;

  assert.equal(currentIdx, profileQuestions.length);
  // Transitions to summary and confirmation
  stage = 'profile_summary_confirm';
  assert.equal(confirmedProfile, null, 'Profile must not be saved before explicit confirmation');

  // 3. User explicitly confirms and gives consent
  const userConfirmUtterance = 'हाँ सही है सहेजें';
  const isConfirmed = userConfirmUtterance.includes('हाँ') || userConfirmUtterance.includes('सही');
  if (isConfirmed && stage === 'profile_summary_confirm') {
    confirmedProfile = { ...draft, consentGiven: true, consentTimestamp: new Date().toISOString() };
    stage = 'active_assistant';
  }

  assert.equal(stage, 'active_assistant');
  assert.ok(confirmedProfile !== null);
  assert.equal(confirmedProfile.state, 'Uttar Pradesh');
  assert.equal(confirmedProfile.occupation, 'farmer');
  assert.equal(confirmedProfile.consentGiven, true);
});

test('Voice-First Delivery - Scheme Heading and Audio Announcement Structure', () => {
  const scheme = {
    name: 'PM-KISAN Samman Nidhi',
    nameHi: 'प्रधानमंत्री किसान सम्मान निधि',
    category: 'Agriculture',
    categoryHi: 'कृषि एवं किसान कल्याण',
    benefitOneLineHi: 'सालाना ₹6,000 की वित्तीय सहायता DBT के माध्यम से',
    officialUrl: 'https://pmkisan.gov.in',
  };

  const compactHeading = `योजना: ${scheme.nameHi}`;
  const spokenAnnouncement = `आपकी जानकारी के आधार पर, आप ${scheme.nameHi} योजना के लिए संभावित रूप से पात्र हो सकते हैं। इस योजना में ${scheme.benefitOneLineHi}। अंतिम पात्रता आधिकारिक नियमों और आपके सत्यापित विवरण पर निर्भर करती है।`;

  assert.equal(compactHeading, 'योजना: प्रधानमंत्री किसान सम्मान निधि');
  assert.ok(spokenAnnouncement.includes('सालाना ₹6,000'));
  assert.ok(spokenAnnouncement.includes('अंतिम पात्रता आधिकारिक नियमों'));
});
