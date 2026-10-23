/**
 * Conversational Follow-Up Context Resolver (followup-context-resolver.ts)
 *
 * Resolves natural multi-turn conversational follow-up questions:
 * - "Explain me more about scheme 1" -> resolves to index 0 of recently presented schemes
 * - "Explain more about this scheme" / "Explain more" -> resolves to active/unambiguous scheme
 * - "Tell me the benefits" -> resolves benefits for active scheme
 * - "What documents are required?" -> resolves required documents for active scheme
 * - "How do I apply?" -> resolves application steps and official portal
 * - "Am I eligible?" -> deterministic eligibility check against confirmed user profile
 * - "Say that again" -> replay intent
 * - "Compare these two schemes" -> side-by-side comparison
 */

import type { LanguageCode } from '../services/voice/types';
import type { SchemeItem } from '../data/real-schemes';
import type { UserProfileState } from '../components/voice-assistant/ProfileEditorCard';

export type FollowUpIntentType =
  | 'explain_scheme_by_index'
  | 'explain_more'
  | 'query_benefits'
  | 'query_documents'
  | 'query_application'
  | 'query_eligibility'
  | 'repeat_last'
  | 'compare_schemes'
  | 'clarification_needed'
  | 'none';

export interface FollowUpResolution {
  intent: FollowUpIntentType;
  resolvedScheme: SchemeItem | null;
  spokenReplyEn: string;
  spokenReplyHi: string;
  clarifyingQuestionEn?: string;
  clarifyingQuestionHi?: string;
  shouldSpeak: boolean;
  replayRequested?: boolean;
}

export function resolveFollowUpUtterance(
  utterance: string,
  recentSchemes: SchemeItem[],
  activeScheme: SchemeItem | null,
  _language: LanguageCode,
  profile: UserProfileState,
  lastSpokenText: string = ''
): FollowUpResolution {
  const clean = utterance.trim().toLowerCase();

  // 1. Replay / Repeat Intent ("Say that again", "repeat", "phir se boliye", "dobara boliye")
  if (
    clean === 'say that again' ||
    clean === 'say that again.' ||
    clean.includes('repeat') ||
    clean.includes('say again') ||
    clean.includes('phir se boliye') ||
    clean.includes('dobara boliye') ||
    clean.includes('फिर से बोलिए') ||
    clean.includes('दोबारा बोलिए')
  ) {
    return {
      intent: 'repeat_last',
      resolvedScheme: activeScheme,
      spokenReplyEn: lastSpokenText || 'There is nothing to repeat yet.',
      spokenReplyHi: lastSpokenText || 'दोहराने के लिए कोई पिछला उत्तर नहीं है।',
      shouldSpeak: true,
      replayRequested: true,
    };
  }

  // 2. Comparison Intent ("Compare these two schemes", "compare schemes")
  if (
    clean.includes('compare these two') ||
    clean.includes('compare schemes') ||
    clean.includes('compare both') ||
    clean.includes('तुलना करें') ||
    clean.includes('दोनों में क्या अंतर है')
  ) {
    if (recentSchemes.length >= 2) {
      const s1 = recentSchemes[0];
      const s2 = recentSchemes[1];
      const replyEn = `Comparing ${s1.name} and ${s2.name}: ${s1.name} provides ${s1.benefitOneLine}. Meanwhile, ${s2.name} provides ${s2.benefitOneLine}. Both require statutory documentation via their official portals.`;
      const replyHi = `${s1.nameHi} और ${s2.nameHi} की तुलना: ${s1.nameHi} में ${s1.benefitOneLineHi} मिलता है। जबकि ${s2.nameHi} में ${s2.benefitOneLineHi} का प्रावधान है।`;
      return {
        intent: 'compare_schemes',
        resolvedScheme: s1,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    } else {
      return {
        intent: 'none',
        resolvedScheme: null,
        spokenReplyEn: 'Please browse or ask for at least two schemes to compare them.',
        spokenReplyHi: 'तुलना करने के लिए कृपया कम से कम दो योजनाओं के बारे में पूछें।',
        shouldSpeak: true,
      };
    }
  }

  // 3. Numbered scheme reference ("scheme 1", "first scheme", "pehle wali yojna")
  let targetIndex: number | null = null;
  if (
    clean.includes('scheme 1') ||
    clean.includes('scheme one') ||
    clean.includes('first scheme') ||
    clean.includes('1st scheme') ||
    clean.includes('पहली योजना') ||
    clean.includes('पहले वाली') ||
    clean.includes('pehli yojna')
  ) {
    targetIndex = 0;
  } else if (
    clean.includes('scheme 2') ||
    clean.includes('scheme two') ||
    clean.includes('second scheme') ||
    clean.includes('2nd scheme') ||
    clean.includes('दूसरी योजना') ||
    clean.includes('doosri yojna')
  ) {
    targetIndex = 1;
  } else if (
    clean.includes('scheme 3') ||
    clean.includes('scheme three') ||
    clean.includes('third scheme') ||
    clean.includes('3rd scheme') ||
    clean.includes('तीसरी योजना') ||
    clean.includes('teesri yojna')
  ) {
    targetIndex = 2;
  }

  if (targetIndex !== null) {
    if (recentSchemes.length > targetIndex) {
      const targetScheme = recentSchemes[targetIndex];
      const replyEn = `${targetScheme.name} (${targetScheme.category}): ${targetScheme.benefitOneLine}. Eligibility: ${targetScheme.eligibility.slice(0, 2).join('; ')}. You can apply at ${targetScheme.officialUrl}.`;
      const replyHi = `${targetScheme.nameHi} (${targetScheme.categoryHi}): ${targetScheme.benefitOneLineHi}। पात्रता: ${targetScheme.eligibilityHi ? targetScheme.eligibilityHi.slice(0, 2).join('; ') : targetScheme.eligibility.slice(0, 2).join('; ')}।`;
      return {
        intent: 'explain_scheme_by_index',
        resolvedScheme: targetScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    } else {
      const replyEn = `Scheme ${targetIndex + 1} is not in the currently presented list.`;
      const replyHi = `योजना ${targetIndex + 1} वर्तमान सूची में उपलब्ध नहीं है।`;
      return {
        intent: 'explain_scheme_by_index',
        resolvedScheme: null,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  // 4. Resolve Context Scheme for general follow-up questions
  let contextScheme: SchemeItem | null = activeScheme;
  if (!contextScheme && recentSchemes.length === 1) {
    contextScheme = recentSchemes[0];
  }

  // Check if multiple schemes exist and query is ambiguous ("explain more about this scheme", "explain more", "tell me more")
  const isExplainMore =
    clean.includes('explain more') ||
    clean.includes('explain me more') ||
    clean.includes('this scheme') ||
    clean.includes('tell me more') ||
    clean.includes('more details') ||
    clean.includes('और बताओ') ||
    clean.includes('विस्तार से बताएं') ||
    clean.includes('aur batao') ||
    clean === 'explain more.' ||
    clean === 'explain more';

  if (isExplainMore) {
    if (!contextScheme && recentSchemes.length > 1) {
      // Ambiguous reference: Ask clarifying question!
      const titles = recentSchemes.slice(0, 2).map((s) => s.name).join(' or ');
      const titlesHi = recentSchemes.slice(0, 2).map((s) => s.nameHi).join(' या ');
      const qEn = `Which scheme would you like to know more about: ${titles}?`;
      const qHi = `आप किस योजना के बारे में विस्तार से जानना चाहते हैं: ${titlesHi}?`;
      return {
        intent: 'clarification_needed',
        resolvedScheme: null,
        spokenReplyEn: qEn,
        spokenReplyHi: qHi,
        clarifyingQuestionEn: qEn,
        clarifyingQuestionHi: qHi,
        shouldSpeak: true,
      };
    }

    if (contextScheme) {
      const replyEn = `${contextScheme.name}: ${contextScheme.benefitOneLine}. Official requirements: ${contextScheme.eligibility.join('. ')}. Key documents: ${contextScheme.documents.join(', ')}. Official link: ${contextScheme.officialUrl}.`;
      const replyHi = `${contextScheme.nameHi}: ${contextScheme.benefitOneLineHi}। पात्रता: ${contextScheme.eligibilityHi ? contextScheme.eligibilityHi.join('। ') : contextScheme.eligibility.join('. ')}। आवश्यक दस्तावेज़: ${contextScheme.documentsHi ? contextScheme.documentsHi.join(', ') : contextScheme.documents.join(', ')}।`;
      return {
        intent: 'explain_more',
        resolvedScheme: contextScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  // 5. Benefits Query ("Tell me the benefits", "benefits", "fayde kya hain")
  if (
    clean.includes('benefit') ||
    clean.includes('fayde') ||
    clean.includes('faayde') ||
    clean.includes('फायदे') ||
    clean.includes('लाभ') ||
    clean.includes('what do i get')
  ) {
    if (contextScheme) {
      const bListEn = contextScheme.benefits.length > 0 ? contextScheme.benefits.join('; ') : contextScheme.benefitOneLine;
      const bListHi = contextScheme.benefitsHi && contextScheme.benefitsHi.length > 0 ? contextScheme.benefitsHi.join('; ') : contextScheme.benefitOneLineHi;
      const replyEn = `Benefits under ${contextScheme.name}: ${bListEn}.`;
      const replyHi = `${contextScheme.nameHi} के अंतर्गत मिलने वाले लाभ: ${bListHi}।`;
      return {
        intent: 'query_benefits',
        resolvedScheme: contextScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  // 6. Documents Query ("What documents are required?", "kaunse document chahiye", "dastavez")
  if (
    clean.includes('document') ||
    clean.includes('dastavez') ||
    clean.includes('kagaz') ||
    clean.includes('दस्तावेज़') ||
    clean.includes('कागज़') ||
    clean.includes('certificate')
  ) {
    if (contextScheme) {
      const docsEn = contextScheme.documents.join(', ');
      const docsHi = contextScheme.documentsHi ? contextScheme.documentsHi.join(', ') : contextScheme.documents.join(', ');
      const replyEn = `Required documents for ${contextScheme.name}: ${docsEn}. All documents are verified via Aadhaar e-KYC or departmental scrutiny.`;
      const replyHi = `${contextScheme.nameHi} के लिए आवश्यक दस्तावेज़: ${docsHi}।`;
      return {
        intent: 'query_documents',
        resolvedScheme: contextScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  // 7. Application Steps Query ("How do I apply?", "aavedan kaise karein")
  if (
    clean.includes('how do i apply') ||
    clean.includes('how to apply') ||
    clean.includes('application') ||
    clean.includes('apply') ||
    clean.includes('आवेदन कैसे') ||
    clean.includes('aavedan') ||
    clean.includes('portal')
  ) {
    if (contextScheme) {
      const replyEn = `To apply for ${contextScheme.name}, submit your application online at the official portal: ${contextScheme.officialUrl}, or visit your nearest Common Service Center (CSC).`;
      const replyHi = `${contextScheme.nameHi} में आवेदन करने के लिए आधिकारिक पोर्टल ${contextScheme.officialUrl} पर जाएं या अपने नजदीकी सीएससी (जन सेवा केंद्र) से संपर्क करें।`;
      return {
        intent: 'query_application',
        resolvedScheme: contextScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  // 8. Eligibility Query ("Am I eligible?", "kya main patra hoon?")
  if (
    clean.includes('am i eligible') ||
    clean.includes('eligible') ||
    clean.includes('patra hoon') ||
    clean.includes('पात्र हूँ') ||
    clean.includes('पात्रता')
  ) {
    if (contextScheme) {
      let isMatch = false;
      let reasons: string[] = [];

      if (profile.occupation && contextScheme.targetOccupations.includes(profile.occupation)) {
        isMatch = true;
        reasons.push(`Occupation matches ${profile.occupation}`);
      }
      if (profile.age) {
        const a = parseInt(profile.age, 10);
        if (!isNaN(a) && a >= contextScheme.minAge && a <= contextScheme.maxAge) {
          reasons.push(`Age ${a} meets the criteria (${contextScheme.minAge}-${contextScheme.maxAge} years)`);
        }
      }

      const replyEn = isMatch
        ? `Based on your profile, you are potentially eligible for ${contextScheme.name}. Criteria met: ${reasons.join(', ')}. Official approval requires revenue verification.`
        : `Your profile may require additional verification for ${contextScheme.name}. Eligibility rules mandate: ${contextScheme.eligibility.slice(0, 2).join('; ')}.`;

      const replyHi = isMatch
        ? `आपकी प्रोफ़ाइल के आधार पर आप ${contextScheme.nameHi} के लिए संभावित पात्र हैं। आधिकारिक स्वीकृति सत्यापन पर निर्भर है।`
        : `आपकी प्रोफ़ाइल के अनुसार ${contextScheme.nameHi} की मुख्य शर्तें हैं: ${contextScheme.eligibilityHi ? contextScheme.eligibilityHi.slice(0, 2).join('; ') : contextScheme.eligibility.slice(0, 2).join('; ')}।`;

      return {
        intent: 'query_eligibility',
        resolvedScheme: contextScheme,
        spokenReplyEn: replyEn,
        spokenReplyHi: replyHi,
        shouldSpeak: true,
      };
    }
  }

  return {
    intent: 'none',
    resolvedScheme: null,
    spokenReplyEn: '',
    spokenReplyHi: '',
    shouldSpeak: false,
  };
}
