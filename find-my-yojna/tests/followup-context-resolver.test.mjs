import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveFollowUpUtterance } from '../src/lib/followup-context-resolver.ts';
import { REAL_SCHEMES } from '../src/data/real-schemes.ts';

const mockSchemes = [
  REAL_SCHEMES[0], // PM-KISAN
  REAL_SCHEMES[1], // Ayushman Bharat
  REAL_SCHEMES[2], // PMAY
];

const mockProfile = {
  state: 'Assam',
  age: '35',
  occupation: 'farmer',
  incomeBracket: 'below_1_lakh',
  category: 'general',
  education: '',
};

test('Follow-up: "Explain me more about scheme 1"', () => {
  const res = resolveFollowUpUtterance(
    'Explain me more about scheme 1',
    mockSchemes,
    null,
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'explain_scheme_by_index');
  assert.ok(res.resolvedScheme);
  assert.equal(res.resolvedScheme.id, mockSchemes[0].id);
  assert.ok(res.spokenReplyEn.includes(mockSchemes[0].name));
});

test('Follow-up: "Explain more about this scheme" with active context', () => {
  const res = resolveFollowUpUtterance(
    'Explain more about this scheme',
    mockSchemes,
    mockSchemes[1], // Ayushman Bharat active
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'explain_more');
  assert.ok(res.resolvedScheme);
  assert.equal(res.resolvedScheme.id, mockSchemes[1].id);
});

test('Follow-up: Ambiguous "Explain more" with multiple schemes triggers clarification question', () => {
  const res = resolveFollowUpUtterance(
    'Explain more',
    mockSchemes, // 3 schemes listed
    null,        // no active scheme
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'clarification_needed');
  assert.ok(res.clarifyingQuestionEn);
  assert.ok(res.clarifyingQuestionEn.includes('?'));
});

test('Follow-up: "Tell me the benefits"', () => {
  const res = resolveFollowUpUtterance(
    'Tell me the benefits',
    mockSchemes,
    mockSchemes[0],
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'query_benefits');
  assert.ok(res.spokenReplyEn.includes('Benefits under'));
});

test('Follow-up: "What documents are required?"', () => {
  const res = resolveFollowUpUtterance(
    'What documents are required?',
    mockSchemes,
    mockSchemes[0],
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'query_documents');
  assert.ok(res.spokenReplyEn.includes('Required documents'));
});

test('Follow-up: "How do I apply?"', () => {
  const res = resolveFollowUpUtterance(
    'How do I apply?',
    mockSchemes,
    mockSchemes[0],
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'query_application');
  assert.ok(res.spokenReplyEn.includes('portal'));
});

test('Follow-up: "Am I eligible?"', () => {
  const res = resolveFollowUpUtterance(
    'Am I eligible?',
    mockSchemes,
    mockSchemes[0], // PM-KISAN, profile is farmer
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'query_eligibility');
  assert.ok(res.spokenReplyEn.includes('eligible'));
});

test('Follow-up: "Say that again" (Replay)', () => {
  const lastText = 'PM-KISAN provides ₹6,000 per year directly to eligible farmers.';
  const res = resolveFollowUpUtterance(
    'Say that again',
    mockSchemes,
    mockSchemes[0],
    'en',
    mockProfile,
    lastText
  );
  assert.equal(res.intent, 'repeat_last');
  assert.equal(res.spokenReplyEn, lastText);
  assert.equal(res.replayRequested, true);
});

test('Follow-up: "Compare these two schemes"', () => {
  const res = resolveFollowUpUtterance(
    'Compare these two schemes',
    mockSchemes,
    null,
    'en',
    mockProfile
  );
  assert.equal(res.intent, 'compare_schemes');
  assert.ok(res.spokenReplyEn.includes('Comparing'));
});
