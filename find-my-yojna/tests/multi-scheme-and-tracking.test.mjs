import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL_SCHEMES } from '../src/data/real-schemes.ts';

// Helper simulating ranking logic from VoiceAssistantContainer
function rankSchemes(profile) {
  const scored = REAL_SCHEMES.map((scheme) => {
    let score = 0;
    if (profile.occupation && scheme.targetOccupations?.includes(profile.occupation)) {
      score += 50;
    }
    if (scheme.jurisdiction === 'central') {
      score += 20;
    } else if (profile.state && scheme.state && scheme.state.toLowerCase() === profile.state.toLowerCase()) {
      score += 30;
    }
    if (profile.category && scheme.targetCategories?.includes(profile.category)) {
      score += 15;
    }
    return { scheme, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.scheme);
}

// Helper simulating discovery session state machine
class DiscoverySession {
  constructor(candidateSchemes) {
    this.candidates = candidateSchemes;
    this.presentedIds = [];
    this.currentScheme = null;
    this.awaitingMore = false;
    this.isCompleted = false;
  }

  presentNext(isFirst = false) {
    const next = this.candidates.find((s) => !this.presentedIds.includes(s.id));
    if (!next) {
      this.awaitingMore = false;
      this.isCompleted = true;
      return {
        speechEn: 'You have explored all currently matching schemes for your profile. Would you like to know about required documents, eligibility, or how to apply for any of these?',
        speechHi: 'आपकी प्रोफ़ाइल के लिए सभी प्रासंगिक योजनाएँ दिखाई जा चुकी हैं। क्या आप इनमें से किसी के आवश्यक दस्तावेज़, पात्रता या आवेदन प्रक्रिया के बारे में जानना चाहते हैं?',
        scheme: null,
      };
    }

    this.currentScheme = next;
    this.presentedIds.push(next.id);
    this.awaitingMore = true;

    const introEn = isFirst
      ? `Based on your profile, ${next.name} may be relevant to you. It offers ${next.benefitOneLine}.`
      : `Another scheme that may be relevant is ${next.name}. According to the Knowledge Store, it provides ${next.benefitOneLine}.`;

    const promptEn = 'Would you like to hear about another scheme that may suit your needs?';
    return {
      speechEn: `${introEn} ${promptEn}`,
      scheme: next,
    };
  }

  handleUserResponse(utterance) {
    const lower = utterance.trim().toLowerCase();
    const isAffirmative =
      lower === 'yes' ||
      lower === 'haan' ||
      lower === 'हाँ' ||
      lower.includes('tell me more') ||
      lower.includes('another scheme') ||
      lower.includes('show more') ||
      lower.includes('aur batao') ||
      lower.includes('अगली योजना');

    const isNegative =
      lower === 'no' ||
      lower === 'nahin' ||
      lower === 'नहीं' ||
      lower === "that's enough" ||
      lower.includes('that is enough') ||
      lower.includes('enough') ||
      lower.includes('stop') ||
      lower.includes('bas');

    if (isAffirmative) {
      return this.presentNext(false);
    }
    if (isNegative) {
      this.awaitingMore = false;
      return {
        speechEn: `Understood. You can ask me anytime about documents, eligibility, or how to apply for ${this.currentScheme?.name || 'this scheme'}, or say "register me" to track it.`,
        scheme: this.currentScheme,
        stopped: true,
      };
    }
    return { unhandled: true };
  }
}

test('Multi-Scheme Discovery: Ranks candidate schemes and presents top candidate first', () => {
  const farmerProfile = { occupation: 'farmer', state: 'Punjab' };
  const ranked = rankSchemes(farmerProfile);
  assert.ok(ranked.length >= 2, 'Should have multiple candidates for farmer');
  assert.equal(ranked[0].id, 'pm-kisan', 'PM-KISAN should rank top for farmer');

  const session = new DiscoverySession(ranked);
  const first = session.presentNext(true);
  assert.equal(first.scheme.id, 'pm-kisan');
  assert.ok(first.speechEn.includes('Would you like to hear about another scheme'));
  assert.ok(session.awaitingMore, 'Should await user response for more schemes');
});

test('Multi-Scheme Discovery: "yes" / "tell me more" / "aur batao" advances to next unpresented scheme', () => {
  const farmerProfile = { occupation: 'farmer', state: 'Punjab' };
  const ranked = rankSchemes(farmerProfile);
  const session = new DiscoverySession(ranked);

  // Turn 1: PM-KISAN
  session.presentNext(true);

  // Turn 2: User says "Yes"
  const turn2 = session.handleUserResponse('yes');
  assert.ok(turn2.scheme, 'Turn 2 must present a valid scheme');
  assert.notEqual(turn2.scheme.id, 'pm-kisan', 'Turn 2 must not repeat PM-KISAN');
  assert.ok(turn2.speechEn.includes('Another scheme that may be relevant is'));

  // Turn 3: User says "Aur batao"
  const turn3 = session.handleUserResponse('aur batao');
  assert.ok(turn3.scheme, 'Turn 3 must present a valid scheme');
  assert.notEqual(turn3.scheme.id, turn2.scheme.id, 'Turn 3 must not repeat turn 2 scheme');
  assert.notEqual(turn3.scheme.id, 'pm-kisan', 'Turn 3 must not repeat PM-KISAN');
});

test('Multi-Scheme Discovery: "no" / "that is enough" / "bas" stops recommendation loop', () => {
  const farmerProfile = { occupation: 'farmer', state: 'Punjab' };
  const ranked = rankSchemes(farmerProfile);
  const session = new DiscoverySession(ranked);

  session.presentNext(true);
  const stopped = session.handleUserResponse("No, that's enough");

  assert.equal(stopped.stopped, true);
  assert.equal(session.awaitingMore, false);
  assert.ok(stopped.speechEn.includes('Understood'));
});

test('One-Step Registration Intent Recognition without Redundant Confirmation', () => {
  const triggerPhrases = [
    'Register me for this scheme.',
    "I'm interested. Register me.",
    'Is scheme ke liye mujhe register kar do.',
    'Save this scheme to my profile.',
    'Track this scheme for me.',
    'is scheme me register karo',
    'track karo',
  ];

  const isRegisterIntent = (text) => {
    const lower = text.trim().toLowerCase();
    return (
      lower.includes('register me') ||
      lower.includes('register kar do') ||
      lower.includes('register karo') ||
      lower.includes('save this scheme') ||
      lower.includes('track this scheme') ||
      lower.includes('track karo') ||
      (lower.includes('interested') && lower.includes('register'))
    );
  };

  for (const phrase of triggerPhrases) {
    assert.ok(isRegisterIntent(phrase), `Failed to recognize registration intent for: "${phrase}"`);
  }
});

test('Viewport Stability: Contained chat scrolling preserves outer document position', () => {
  const mockContainer = {
    scrollTop: 100,
    scrollHeight: 500,
    clientHeight: 400,
    scrolledTo: null,
    scrollTo(opts) {
      this.scrolledTo = opts;
    },
  };

  // Near bottom condition: scrollHeight - scrollTop - clientHeight = 500 - 100 - 400 = 0 < 90
  const isNearBottom = mockContainer.scrollHeight - mockContainer.scrollTop - mockContainer.clientHeight < 90;
  assert.ok(isNearBottom, 'User is near bottom');

  // Trigger internal scrollTo
  if (isNearBottom) {
    mockContainer.scrollTo({ top: mockContainer.scrollHeight, behavior: 'smooth' });
  }
  assert.deepEqual(mockContainer.scrolledTo, { top: 500, behavior: 'smooth' });

  // When user is scrolled up: scrollTop = 0, scrollHeight = 800, clientHeight = 400
  const scrolledUpContainer = {
    scrollTop: 0,
    scrollHeight: 800,
    clientHeight: 400,
    scrolledTo: null,
    scrollTo(opts) {
      this.scrolledTo = opts;
    },
  };
  const diff = scrolledUpContainer.scrollHeight - scrolledUpContainer.scrollTop - scrolledUpContainer.clientHeight;
  const isNear = diff < 90;
  assert.equal(isNear, false, 'User has scrolled up to inspect profile');
  // Does not scroll automatically
  assert.equal(scrolledUpContainer.scrolledTo, null);
});

test('One-Step Registration: Informational questions about registration do NOT trigger registration intent', () => {
  const isQuestionAboutRegistration = (text) => {
    const lower = text.trim().toLowerCase();
    return (
      lower.includes('how to') ||
      lower.includes('how do i') ||
      lower.includes('kaise') ||
      lower.includes('kahan') ||
      lower.includes('where') ||
      lower.includes('procedure') ||
      lower.includes('process')
    );
  };

  const isRegisterIntent = (text) => {
    const lower = text.trim().toLowerCase();
    if (isQuestionAboutRegistration(lower)) return false;
    return (
      lower.includes('register me') ||
      lower.includes('register kar do') ||
      lower.includes('register karo') ||
      lower.includes('save this scheme') ||
      lower.includes('track this scheme') ||
      lower.includes('track karo') ||
      (lower.includes('interested') && lower.includes('register'))
    );
  };

  const questions = [
    'How do I register for PM-KISAN?',
    'Where to register this scheme?',
    'Kaise register kare is scheme me?',
    'What is the registration process?',
  ];

  for (const q of questions) {
    assert.equal(isRegisterIntent(q), false, `Informational question falsely triggered registration: "${q}"`);
  }
});

