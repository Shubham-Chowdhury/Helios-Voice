import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSchemeChangeNotice } from '../src/lib/scheme-change-parser.ts';

test('Scheme Change Voice Notice: Parses eligibility criteria & deadline updates cleanly', () => {
  const rawMessage =
    'Update to a scheme you are tracking (PMKVY 4.0 (Skill Development Scheme)): Admin knowledge update (eligibility criteria updated; application deadline / timeline updated). Please review the latest instructions.';

  const details = parseSchemeChangeNotice(
    'notif-test-pmkvy-1',
    'pmkvy',
    'PMKVY 4.0 (Skill Development Scheme)',
    rawMessage,
    'tracked_scheme_update'
  );

  assert.equal(details.schemeId, 'pmkvy');
  assert.equal(details.schemeTitle, 'PMKVY 4.0 (Skill Development Scheme)');
  assert.ok(details.parsedChanges.length >= 2, 'Should identify both eligibility and deadline changes');

  const titlesEn = details.parsedChanges.map((c) => c.titleEn);
  assert.ok(titlesEn.includes('Eligibility Criteria Revised'), 'Must include eligibility revision');
  assert.ok(titlesEn.includes('Application Deadline & Timeline Updated'), 'Must include deadline update');

  // Spoken voice messages
  assert.ok(
    details.spokenExplanationEn.includes('eligibility criteria have been revised'),
    'English spoken explanation must explain eligibility criteria change'
  );
  assert.ok(
    details.spokenExplanationEn.includes('application deadline and timeline have been updated'),
    'English spoken explanation must explain deadline change'
  );

  assert.ok(
    details.spokenExplanationHi.includes('पात्रता मानदंडों में बदलाव हुआ है'),
    'Hindi spoken explanation must explain eligibility criteria change in Hindi'
  );
  assert.ok(
    details.spokenExplanationHi.includes('आवेदन की अंतिम तिथि और समय-सीमा अपडेट की गई है'),
    'Hindi spoken explanation must explain deadline change in Hindi'
  );
});

test('Scheme Change Voice Notice: Handles mandatory document and benefits updates', () => {
  const rawMessage =
    'Update to a scheme you are tracking (PM-KISAN): Mandatory e-KYC document requirement added (benefits have been revised; required documents section has changed). Please review the latest instructions.';

  const details = parseSchemeChangeNotice(
    'notif-test-pmkisan-1',
    'pm-kisan',
    'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    rawMessage
  );

  const titlesEn = details.parsedChanges.map((c) => c.titleEn);
  assert.ok(titlesEn.includes('Benefit & Subsidy Terms Updated'));
  assert.ok(titlesEn.includes('Mandatory Documents Checklist Updated'));
  assert.ok(details.spokenExplanationEn.includes('benefit amounts and assistance terms have been updated'));
  assert.ok(details.spokenExplanationHi.includes('आवश्यक दस्तावेज़ों और सत्यापन निर्देशों में बदलाव हुआ है'));
});
