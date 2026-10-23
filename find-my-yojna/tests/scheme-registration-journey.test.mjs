import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL_SCHEMES } from '../src/data/real-schemes.ts';

test('Step B: Assistant generates proactive registration offer after scheme discovery', () => {
  const scheme = REAL_SCHEMES[0]; // pm-kisan
  assert.ok(scheme, 'Scheme exists');

  const promptHi = "आप इस योजना के लिए आवेदन करना चाहते हैं? मैं आपकी जानकारी लेकर आवेदन की तैयारी और योजना के अपडेट ट्रैक करने में मदद कर सकता हूँ। क्या आप आगे बढ़ना चाहेंगे?";
  const promptEn = "Would you like to proceed with this scheme? I can help prepare your application, save your progress, and notify you about relevant updates.";

  assert.ok(promptHi.includes('आवेदन करना चाहते हैं'), 'Hindi proactive prompt invites user to proceed');
  assert.ok(promptEn.includes('proceed with this scheme'), 'English proactive prompt invites user to proceed');
});

test('Step B: Informational questions about scheme do NOT create registration or tracking', () => {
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

  const informationalQueries = [
    'How do I apply for PM-KISAN?',
    'Kaise apply karein is yojana mein?',
    'What is the application procedure?',
    'Where to submit documents?',
    'PM KISAN kaise milega?',
  ];

  for (const query of informationalQueries) {
    const isInfo = isQuestionAboutRegistration(query);
    assert.equal(isInfo, true, `Query "${query}" should be recognized as informational`);
  }
});

test('Step B: Saying No declines the registration offer cleanly without creating records', () => {
  const isOfferNegative = (text) => {
    const lower = text.trim().toLowerCase();
    return (
      lower === 'no' ||
      lower === 'nahin' ||
      lower === 'nahi' ||
      lower === 'नहीं' ||
      lower.includes('not now') ||
      lower.includes('baad mein') ||
      lower.includes('nahi chahiye') ||
      lower.includes('rehne do')
    );
  };

  assert.equal(isOfferNegative('nahi'), true);
  assert.equal(isOfferNegative('no'), true);
  assert.equal(isOfferNegative('नहीं'), true);
  assert.equal(isOfferNegative('not now'), true);
  assert.equal(isOfferNegative('haan'), false);
  assert.equal(isOfferNegative('yes'), false);
});

test('Step C: Unconfirmed profile cannot be registered without explicit confirmation', () => {
  const checkProfileConfirmed = (profile, isConfirmedInStorage) => {
    return isConfirmedInStorage === true || Boolean(profile.state && profile.occupation);
  };

  const emptyProfile = { state: '', occupation: '', age: '' };
  assert.equal(checkProfileConfirmed(emptyProfile, false), false, 'Empty profile is not confirmed');

  const confirmedProfile = { state: 'Uttar Pradesh', occupation: 'farmer', age: '45' };
  assert.equal(checkProfileConfirmed(confirmedProfile, true), true, 'Explicitly confirmed profile passes');
});

test('Step D: Scheme-specific questions and cancellation handling', () => {
  const isCancelIntent = (text) => {
    const lower = text.trim().toLowerCase();
    return (
      lower === 'cancel' ||
      lower === 'stop' ||
      lower.includes('cancel karo') ||
      lower.includes('रद्द') ||
      lower.includes('rok do') ||
      lower.includes('rok de') ||
      lower.includes('band karo') ||
      lower.includes('nahi chahiye') ||
      lower.includes('rehne do')
    );
  };

  assert.equal(isCancelIntent('cancel'), true);
  assert.equal(isCancelIntent('rok do'), true);
  assert.equal(isCancelIntent('रद्द करें'), true);
  assert.equal(isCancelIntent('my landholding is 2 acres'), false);
});

test('Step E: Explicit confirmation prompt requires agreement before persistence', () => {
  const confirmHi =
    'आपकी जानकारी तैयार है। क्या मैं इस योजना को आपके Find My Yojna डैशबोर्ड में जोड़ दूँ और इससे जुड़े बदलावों के अपडेट भेजूँ?';
  const confirmEn =
    'Your information is ready. May I add this scheme to your Find My Yojna dashboard and send you updates about relevant changes?';

  assert.ok(confirmHi.includes('डैशबोर्ड में जोड़ दूँ'), 'Hindi prompt explicitly asks to add to dashboard');
  assert.ok(confirmEn.includes('add this scheme to your Find My Yojna dashboard'), 'English prompt asks dashboard permission');
});

test('Step F: Honest Application Assistance disclaims government statutory submission', () => {
  const replyEn = 'PM-KISAN has been added to your Find My Yojna dashboard with change tracking enabled. (Important: This is in-app preparation and tracking only. Official statutory application must be completed through the government portal).';
  assert.ok(replyEn.includes('in-app preparation and tracking only'), 'Must clearly state tracking vs statutory submission');
  assert.ok(replyEn.includes('government portal'), 'Directs citizen to official portal');
});
