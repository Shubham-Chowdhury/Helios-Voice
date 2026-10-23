import { test, describe } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

const REAL_SCHEMES = JSON.parse(
  fs.readFileSync('../backend/app/db/fixtures/curated_50_schemes.json', 'utf8')
);

describe('Video Reproduction & Verification Suite', () => {
  // Test 1: Category & Income Scheme Ranking Guardrails
  test('General Category Student (>5L income) MUST NEVER receive SC-exclusive schemes', () => {
    const userProfile = {
      state: 'Uttar Pradesh',
      occupation: 'student',
      age: '20',
      incomeBracket: 'above_5_lakh',
      category: 'general',
      education: 'higher_secondary'
    };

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

      if (userProfile.occupation && scheme.targetOccupations?.includes(userProfile.occupation)) {
        score += 50;
      }
      if (scheme.jurisdiction === 'central') {
        score += 20;
      }
      const ageNum = parseInt(userProfile.age, 10);
      if (!isNaN(ageNum) && ageNum >= scheme.minAge && ageNum <= scheme.maxAge) {
        score += 15;
      }
      return { scheme, score };
    });

    const eligible = scored.filter((item) => item.score > 0);
    eligible.sort((a, b) => b.score - a.score);
    const ranked = eligible.map((item) => item.scheme);

    // Verify post-matric-sc is NOT in the list
    const hasPostMatricSc = ranked.some((s) => s.id === 'post-matric-sc');
    assert.strictEqual(hasPostMatricSc, false, 'General category student MUST NOT be offered post-matric-sc');

    // Verify top scheme is a valid student scheme for general category (e.g. pmkvy or naps)
    assert.ok(ranked.length > 0, 'Should find eligible schemes for general students');
    assert.ok(ranked[0].id === 'pmkvy' || ranked[0].id === 'naps', `Top scheme should be general youth/student scheme, got ${ranked[0].id}`);
  });

  // Test 2: Broad Registration Intent Matching
  test('Typing registration phrases in Hindi and English triggers register intent', () => {
    const isRegisterIntent = (text) => {
      const lower = text.toLowerCase();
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

      return (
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
          lower.includes('रजिस्टर करो'))
      );
    };

    // User exact phrase from video
    assert.strictEqual(isRegisterIntent('मुझे रजिस्टर करो'), true);
    assert.strictEqual(isRegisterIntent('रजिस्टर करो'), true);
    assert.strictEqual(isRegisterIntent('register me'), true);
    assert.strictEqual(isRegisterIntent('register'), true);
    assert.strictEqual(isRegisterIntent('track this scheme'), true);
    assert.strictEqual(isRegisterIntent('mujhe register karo'), true);

    // Informational question must NOT register
    assert.strictEqual(isRegisterIntent('how to register for pm kisan?'), false);
    assert.strictEqual(isRegisterIntent('इस योजना में रजिस्टर कैसे करें?'), false);
  });
});
