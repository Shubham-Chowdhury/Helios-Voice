import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeStateAnswer,
  normalizeAgeAnswer,
  normalizeOccupationAnswer,
  normalizeIncomeAnswer,
  normalizeCategoryAnswer,
  normalizeAnswerForPendingQuestion,
} from '../src/lib/profile-voice-normalizer.ts';

test('Voice Answer - State: "Assam"', () => {
  const res = normalizeStateAnswer('Assam');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'Assam');
});

test('Voice Answer - State: "I live in Punjab."', () => {
  const res = normalizeStateAnswer('I live in Punjab.');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'Punjab');
});

test('Voice Answer - State Hindi: "असम में रहता हूँ"', () => {
  const res = normalizeStateAnswer('असम में रहता हूँ');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'Assam');
});

test('Voice Answer - Age: "I am 62 years old."', () => {
  const res = normalizeAgeAnswer('I am 62 years old.');
  assert.ok(res);
  assert.equal(res.canonicalValue, '62');
});

test('Voice Answer - Age Hindi: "मेरी उम्र बासठ साल है"', () => {
  const res = normalizeAgeAnswer('मेरी उम्र बासठ साल है');
  assert.ok(res);
  assert.equal(res.canonicalValue, '62');
});

test('Voice Answer - Occupation: "I am a student."', () => {
  const res = normalizeOccupationAnswer('I am a student.');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'student');
});

test('Voice Answer - Occupation Hindi: "मैं एक किसान हूँ"', () => {
  const res = normalizeOccupationAnswer('मैं एक किसान हूँ');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'farmer');
});

test('Voice Answer - Income: "My family\'s annual income is two lakh rupees."', () => {
  const res = normalizeIncomeAnswer("My family's annual income is two lakh rupees.");
  assert.ok(res);
  assert.equal(res.canonicalValue, '1_to_2_5_lakh');
});

test('Voice Answer - Income BPL: "हम गरीबी रेखा के नीचे हैं, बीपीएल कार्ड है"', () => {
  const res = normalizeIncomeAnswer('हम गरीबी रेखा के नीचे हैं, बीपीएल कार्ड है');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'below_1_lakh');
});

test('Voice Answer - Category: "OBC category"', () => {
  const res = normalizeCategoryAnswer('OBC category');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'obc');
});

test('Voice Answer - Guard: Unrelated speech does NOT fabricate', () => {
  assert.equal(normalizeCategoryAnswer('I love apples'), null);
  assert.equal(normalizeStateAnswer('The weather is nice today'), null);
  assert.equal(normalizeAgeAnswer('The blue car drove by'), null);
});

test('Universal Dispatcher - Pending question routing', () => {
  const stateRes = normalizeAnswerForPendingQuestion('state', 'Assam');
  assert.ok(stateRes);
  assert.equal(stateRes.canonicalValue, 'Assam');

  const ageRes = normalizeAnswerForPendingQuestion('age', '62');
  assert.ok(ageRes);
  assert.equal(ageRes.canonicalValue, '62');
});

test('Voice Answer - Age Range: "25 to 40" normalizes to midpoint 33', () => {
  const res = normalizeAgeAnswer('25 to 40');
  assert.ok(res);
  assert.equal(res.canonicalValue, '33');
});

test('Voice Answer - Income: "about 5 lakh" normalizes to 2_5_to_5_lakh', () => {
  const res = normalizeIncomeAnswer('about 5 lakh');
  assert.ok(res);
  assert.equal(res.canonicalValue, '2_5_to_5_lakh');
});

test('Voice Answer - Income: "above 5 lakh" normalizes to above_5_lakh', () => {
  const res = normalizeIncomeAnswer('above 5 lakh');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'above_5_lakh');
});

test('Voice Answer - Category: "Schedule Caste" without d normalizes to sc', () => {
  const res = normalizeCategoryAnswer('Schedule Caste');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'sc');
});

test('Voice Answer - Category: "Schedule Tribe" normalizes to st', () => {
  const res = normalizeCategoryAnswer('Schedule Tribe');
  assert.ok(res);
  assert.equal(res.canonicalValue, 'st');
});
