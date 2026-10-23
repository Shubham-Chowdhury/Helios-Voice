/**
 * Profile Voice Normalizer (profile-voice-normalizer.ts)
 *
 * Parses natural English, Hindi, and Hinglish spoken utterances into canonical
 * values for each supported onboarding profile question.
 */

export interface NormalizedFieldResult {
  success: boolean;
  fieldId: string;
  rawText: string;
  canonicalValue: string;
  displayLabelEn: string;
  displayLabelHi: string;
  confidence: number; // 0.0 - 1.0
  explanation?: string;
}

export const ALL_INDIAN_STATES: Array<{ canonical: string; aliases: string[] }> = [
  { canonical: 'Andhra Pradesh', aliases: ['andhra pradesh', 'andhra', 'आंध्र प्रदेश', 'आन्ध्र'] },
  { canonical: 'Arunachal Pradesh', aliases: ['arunachal pradesh', 'arunachal', 'अरुणाचल प्रदेश'] },
  { canonical: 'Assam', aliases: ['assam', 'asam', 'asom', 'असम', 'आसाम'] },
  { canonical: 'Bihar', aliases: ['bihar', 'बिहार'] },
  { canonical: 'Chhattisgarh', aliases: ['chhattisgarh', 'chattisgarh', 'छत्तीसगढ़'] },
  { canonical: 'Goa', aliases: ['goa', 'गोवा'] },
  { canonical: 'Gujarat', aliases: ['gujarat', 'गुजरात'] },
  { canonical: 'Haryana', aliases: ['haryana', 'हरियाणा'] },
  { canonical: 'Himachal Pradesh', aliases: ['himachal pradesh', 'himachal', 'हिमाचल प्रदेश'] },
  { canonical: 'Jharkhand', aliases: ['jharkhand', 'झारखंड', 'झारखण्ड'] },
  { canonical: 'Karnataka', aliases: ['karnataka', 'कर्नाटक'] },
  { canonical: 'Kerala', aliases: ['kerala', 'केरल', 'केरला'] },
  { canonical: 'Madhya Pradesh', aliases: ['madhya pradesh', 'mp', 'एम पी', 'मध्य प्रदेश'] },
  { canonical: 'Maharashtra', aliases: ['maharashtra', 'महाराष्ट्र'] },
  { canonical: 'Manipur', aliases: ['manipur', 'मणिपुर'] },
  { canonical: 'Meghalaya', aliases: ['meghalaya', 'मेघालय'] },
  { canonical: 'Mizoram', aliases: ['mizoram', 'मिजोरम'] },
  { canonical: 'Nagaland', aliases: ['nagaland', 'नागालैंड'] },
  { canonical: 'Odisha', aliases: ['odisha', 'orissa', 'ओडिशा', 'उड़ीसा'] },
  { canonical: 'Punjab', aliases: ['punjab', 'पंजाब'] },
  { canonical: 'Rajasthan', aliases: ['rajasthan', 'राजस्थान'] },
  { canonical: 'Sikkim', aliases: ['sikkim', 'सिक्किम'] },
  { canonical: 'Tamil Nadu', aliases: ['tamil nadu', 'tamilnadu', 'तमिलनाडु', 'तमिल नाडु'] },
  { canonical: 'Telangana', aliases: ['telangana', 'तेलंगाना'] },
  { canonical: 'Tripura', aliases: ['tripura', 'त्रिपुरा'] },
  { canonical: 'Uttar Pradesh', aliases: ['uttar pradesh', 'up', 'यू पी', 'यूपी', 'उत्तर प्रदेश'] },
  { canonical: 'Uttarakhand', aliases: ['uttarakhand', 'uttaranchal', 'उत्तराखंड', 'उत्तरांचल'] },
  { canonical: 'West Bengal', aliases: ['west bengal', 'bengal', 'पश्चिम बंगाल', 'बंगाल'] },
  { canonical: 'Delhi', aliases: ['delhi', 'new delhi', 'दिल्ली', 'नई दिल्ली'] },
  { canonical: 'Jammu and Kashmir', aliases: ['jammu and kashmir', 'jammu', 'kashmir', 'जम्मू और कश्मीर', 'कश्मीर'] },
  { canonical: 'Ladakh', aliases: ['ladakh', 'लद्दाख'] },
  { canonical: 'Puducherry', aliases: ['puducherry', 'pondicherry', 'पुडुचेरी'] },
  { canonical: 'Chandigarh', aliases: ['chandigarh', 'चंडीगढ़'] },
  { canonical: 'All India', aliases: ['all india', 'central', 'pan india', 'संपूर्ण भारत', 'पूरा भारत', 'केंद्रीय'] },
];

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, 'twenty one': 21, 'twenty two': 22, 'twenty three': 23,
  'twenty four': 24, 'twenty five': 25, 'twenty six': 26, 'twenty seven': 27, 'twenty eight': 28,
  'twenty nine': 29, thirty: 30, 'thirty one': 31, 'thirty two': 32, 'thirty three': 33, 'thirty four': 34,
  'thirty five': 35, 'thirty six': 36, 'thirty seven': 37, 'thirty eight': 38, 'thirty nine': 39,
  forty: 40, 'forty five': 45, fifty: 50, 'fifty five': 55, sixty: 60, 'sixty one': 61, 'sixty two': 62,
  'sixty three': 63, 'sixty four': 64, 'sixty five': 65, seventy: 70, seventyfive: 75, eighty: 80,
  ninety: 90,
  // Hindi words
  'बीस': 20, 'इक्कीस': 21, 'बाईस': 22, 'तेईस': 23, 'चौबीस': 24, 'पच्चीस': 25, 'छब्बीस': 26,
  'सत्ताईस': 27, 'अट्ठाईस': 28, 'उनतीस': 29, 'तीस': 30, 'इकत्तीस': 31, 'बत्तीस': 32, 'पैंतीस': 35,
  'चालीस': 40, 'पैंतालीस': 45, 'पचास': 50, 'पचपन': 55, 'साठ': 60, 'इकसठ': 61, 'बासठ': 62,
  'पैंसठ': 65, 'सत्तर': 70, 'पचहत्तर': 75, 'अस्सी': 80,
};

export function normalizeStateAnswer(utterance: string): NormalizedFieldResult | null {
  const clean = utterance.trim().toLowerCase();
  
  // Sort aliases by length descending to match multi-word states first (e.g. "Uttar Pradesh" before "Pradesh")
  for (const entry of ALL_INDIAN_STATES) {
    for (const alias of entry.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\b|\\s)${escaped}(\\b|\\s|$)`, 'i');
      if (regex.test(clean) || clean.includes(alias)) {
        return {
          success: true,
          fieldId: 'state',
          rawText: utterance,
          canonicalValue: entry.canonical,
          displayLabelEn: entry.canonical,
          displayLabelHi: entry.aliases.find(a => /[\u0900-\u097F]/.test(a)) || entry.canonical,
          confidence: 0.95,
        };
      }
    }
  }

  return null;
}

export function normalizeAgeAnswer(utterance: string): NormalizedFieldResult | null {
  const clean = utterance.trim().toLowerCase();

  // 1. Age range match: "25 to 40", "25-40", "25 se 40", "25 se 40 saal"
  const rangeMatch = clean.match(/(\d{1,2})\s*(?:to|-|se|तक)\s*(\d{1,2})/);
  if (rangeMatch) {
    const minAge = parseInt(rangeMatch[1], 10);
    const maxAge = parseInt(rangeMatch[2], 10);
    if (minAge >= 5 && maxAge <= 110 && minAge < maxAge) {
      const midAge = Math.round((minAge + maxAge) / 2);
      return {
        success: true,
        fieldId: 'age',
        rawText: utterance,
        canonicalValue: String(midAge),
        displayLabelEn: `${minAge} to ${maxAge} years (${midAge})`,
        displayLabelHi: `${minAge} से ${maxAge} वर्ष (${midAge})`,
        confidence: 0.95,
      };
    }
  }

  // 2. Direct digit match: "62", "I am 62 years old", "उम्र 62 साल", "62 years", "62"
  const digitMatch = clean.match(/\b(\d{1,2})\b/);
  if (digitMatch) {
    const ageNum = parseInt(digitMatch[1], 10);
    if (ageNum >= 5 && ageNum <= 105) {
      return {
        success: true,
        fieldId: 'age',
        rawText: utterance,
        canonicalValue: String(ageNum),
        displayLabelEn: `${ageNum} years`,
        displayLabelHi: `${ageNum} वर्ष`,
        confidence: 0.95,
      };
    }
  }

  // 3. Word numbers (e.g. "sixty two", "बासठ")
  const sortedWords = Object.entries(NUMBER_WORDS).sort((a, b) => b[0].length - a[0].length);
  for (const [word, val] of sortedWords) {
    const isAscii = /^[a-z ]+$/.test(word);
    const matched = isAscii ? new RegExp(`\\b${word}\\b`, 'i').test(clean) : clean.includes(word);
    if (matched) {
      return {
        success: true,
        fieldId: 'age',
        rawText: utterance,
        canonicalValue: String(val),
        displayLabelEn: `${val} years`,
        displayLabelHi: `${val} वर्ष`,
        confidence: 0.90,
      };
    }
  }

  return null;
}

export function normalizeOccupationAnswer(utterance: string): NormalizedFieldResult | null {
  const clean = utterance.trim().toLowerCase();

  const OCCUPATIONS: Array<{
    canonical: string;
    labelEn: string;
    labelHi: string;
    keywords: string[];
  }> = [
    {
      canonical: 'farmer',
      labelEn: 'Farmer / Cultivator',
      labelHi: 'किसान / काश्तकार',
      keywords: ['farmer', 'cultivator', 'agriculture', 'kheti', 'kisan', 'किसान', 'काश्तकार', 'खेती', 'krishi'],
    },
    {
      canonical: 'student',
      labelEn: 'Student',
      labelHi: 'विद्यार्थी (छात्र)',
      keywords: ['student', 'study', 'studying', 'college', 'school', 'chhatra', 'vidyarthi', 'विद्यार्थी', 'छात्र', 'छात्रा', 'पढ़ाई'],
    },
    {
      canonical: 'artisan_craftsperson',
      labelEn: 'Artisan / Craftsperson',
      labelHi: 'कारीगर / शिल्पकार',
      keywords: ['artisan', 'craftsperson', 'craftsman', 'weaver', 'potter', 'karigar', 'shilpkar', 'कारीगर', 'शिल्पकार', 'बुनकर', 'कुम्हार'],
    },
    {
      canonical: 'street_vendor_micro_entrepreneur',
      labelEn: 'Small Vendor / Shopkeeper',
      labelHi: 'दुकानदार / रेहड़ी-पटरी',
      keywords: ['vendor', 'shopkeeper', 'shop', 'vendor', 'hawker', 'rehri', 'patri', 'thela', 'दुकानदार', 'दुकान', 'रेहड़ी', 'पटरी', 'फेरीवाला'],
    },
    {
      canonical: 'agricultural_laborer',
      labelEn: 'Daily Wage Laborer',
      labelHi: 'दैनिक मजदूर / श्रमिक',
      keywords: ['laborer', 'labour', 'daily wage', 'wage worker', 'majdoor', 'mazdoor', 'shramik', 'dihadi', 'मजदूर', 'श्रमिक', 'दिहाड़ी'],
    },
    {
      canonical: 'unemployed_jobseeker',
      labelEn: 'Unemployed / Jobseeker',
      labelHi: 'बेरोजगार / नौकरी खोजकर्ता',
      keywords: ['unemployed', 'jobseeker', 'seeking job', 'looking for work', 'berojgar', 'naukri', 'बेरोजगार', 'नौकरी'],
    },
    {
      canonical: 'retired_senior',
      labelEn: 'Senior Citizen / Retired',
      labelHi: 'वरिष्ठ नागरिक / सेवानिवृत्त',
      keywords: ['senior citizen', 'retired', 'pensioner', 'elderly', 'bujurg', 'sevanivritt', 'वरिष्ठ नागरिक', 'बुजुर्ग', 'पेंशनर', 'सेवानिवृत्त'],
    },
  ];

  for (const occ of OCCUPATIONS) {
    for (const kw of occ.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\b|\\s)${escaped}(\\b|\\s|$)`, 'i');
      if (regex.test(clean) || clean.includes(kw)) {
        return {
          success: true,
          fieldId: 'occupation',
          rawText: utterance,
          canonicalValue: occ.canonical,
          displayLabelEn: occ.labelEn,
          displayLabelHi: occ.labelHi,
          confidence: 0.95,
        };
      }
    }
  }

  return null;
}

export function normalizeIncomeAnswer(utterance: string): NormalizedFieldResult | null {
  const clean = utterance.trim().toLowerCase();

  // 1. Above 5 Lakh (Check this before generic '5 lakh' to avoid false positives)
  if (
    clean.includes('above 5') ||
    clean.includes('above five') ||
    clean.includes('more than 5') ||
    clean.includes('greater than 5') ||
    clean.includes('5 lakh se zyada') ||
    clean.includes('5 lakh se adhik') ||
    clean.includes('5 लाख से अधिक') ||
    clean.includes('5 लाख से ज्यादा') ||
    clean.includes('6 lakh') ||
    clean.includes('six lakh') ||
    clean.includes('8 lakh') ||
    clean.includes('10 lakh') ||
    clean.includes('छह लाख') ||
    clean.includes('दस लाख') ||
    clean.includes('600000') ||
    clean.includes('800000') ||
    clean.includes('1000000')
  ) {
    return {
      success: true,
      fieldId: 'incomeBracket',
      rawText: utterance,
      canonicalValue: 'above_5_lakh',
      displayLabelEn: 'Above ₹5,00,000',
      displayLabelHi: '₹5 लाख से अधिक',
      confidence: 0.95,
    };
  }

  // 2. BPL or Below 1 Lakh
  if (
    clean.includes('bpl') ||
    clean.includes('below poverty') ||
    clean.includes('बीपीएल') ||
    clean.includes('गरीबी रेखा') ||
    clean.includes('below 1 lakh') ||
    clean.includes('1 lakh se kam') ||
    clean.includes('1 लाख से कम') ||
    clean.includes('50000') ||
    clean.includes('50,000') ||
    clean.includes('80000') ||
    clean.includes('80,000') ||
    clean.includes('fifty thousand') ||
    clean.includes('seventy thousand')
  ) {
    return {
      success: true,
      fieldId: 'incomeBracket',
      rawText: utterance,
      canonicalValue: 'below_1_lakh',
      displayLabelEn: 'Below ₹1,00,000 (BPL)',
      displayLabelHi: '₹1 लाख से कम (बीपीएल)',
      confidence: 0.95,
    };
  }

  // 3. 1 to 2.5 Lakh (e.g. "two lakh", "2 lakh", "दो लाख", "1.5 lakh", "150000", "200000")
  if (
    clean.includes('2 lakh') ||
    clean.includes('two lakh') ||
    clean.includes('दो लाख') ||
    clean.includes('1.5 lakh') ||
    clean.includes('one and half lakh') ||
    clean.includes('डेढ़ लाख') ||
    clean.includes('1 to 2.5') ||
    clean.includes('1 से 2.5') ||
    clean.includes('200000') ||
    clean.includes('150000')
  ) {
    return {
      success: true,
      fieldId: 'incomeBracket',
      rawText: utterance,
      canonicalValue: '1_to_2_5_lakh',
      displayLabelEn: '₹1,00,000 to ₹2,50,000',
      displayLabelHi: '₹1 लाख से ₹2.5 लाख',
      confidence: 0.95,
    };
  }

  // 4. 2.5 to 5 Lakh (e.g. "about 5 lakh", "around 5 lakh", "5 lakh", "3 lakh", "4 lakh", "तीन लाख", "चार लाख")
  if (
    clean.includes('about 5 lakh') ||
    clean.includes('around 5 lakh') ||
    clean.includes('approx 5 lakh') ||
    clean.includes('लगभग 5 लाख') ||
    clean.includes('5 lakh') ||
    clean.includes('five lakh') ||
    clean.includes('पांच लाख') ||
    clean.includes('पाँच लाख') ||
    clean.includes('3 lakh') ||
    clean.includes('three lakh') ||
    clean.includes('4 lakh') ||
    clean.includes('four lakh') ||
    clean.includes('तीन लाख') ||
    clean.includes('चार लाख') ||
    clean.includes('2.5 to 5') ||
    clean.includes('2.5 से 5') ||
    clean.includes('300000') ||
    clean.includes('400000') ||
    clean.includes('500000')
  ) {
    return {
      success: true,
      fieldId: 'incomeBracket',
      rawText: utterance,
      canonicalValue: '2_5_to_5_lakh',
      displayLabelEn: '₹2,50,000 to ₹5,00,000',
      displayLabelHi: '₹2.5 लाख से ₹5 लाख',
      confidence: 0.95,
    };
  }

  return null;
}

export function normalizeCategoryAnswer(utterance: string): NormalizedFieldResult | null {
  const clean = utterance.trim().toLowerCase();

  if (
    /\b(general|open|samanya)\b/i.test(clean) ||
    clean.includes('सामान्य')
  ) {
    return {
      success: true,
      fieldId: 'category',
      rawText: utterance,
      canonicalValue: 'general',
      displayLabelEn: 'General',
      displayLabelHi: 'सामान्य (General)',
      confidence: 0.95,
    };
  }

  if (
    /\b(obc|pichhda)\b/i.test(clean) ||
    clean.includes('other backward') ||
    clean.includes('अन्य पिछड़ा') ||
    clean.includes('पिछड़ा वर्ग')
  ) {
    return {
      success: true,
      fieldId: 'category',
      rawText: utterance,
      canonicalValue: 'obc',
      displayLabelEn: 'OBC (Other Backward Class)',
      displayLabelHi: 'अन्य पिछड़ा वर्ग (OBC)',
      confidence: 0.95,
    };
  }

  if (
    /\b(sc|dalit)\b/i.test(clean) ||
    clean.includes('scheduled caste') ||
    clean.includes('schedule caste') ||
    clean.includes('अनुसूचित जाति')
  ) {
    return {
      success: true,
      fieldId: 'category',
      rawText: utterance,
      canonicalValue: 'sc',
      displayLabelEn: 'SC (Scheduled Caste)',
      displayLabelHi: 'अनुसूचित जाति (SC)',
      confidence: 0.95,
    };
  }

  if (
    /\b(st|adivasi)\b/i.test(clean) ||
    clean.includes('scheduled tribe') ||
    clean.includes('schedule tribe') ||
    clean.includes('अनुसूचित जनजाति') ||
    clean.includes('आदिवासी')
  ) {
    return {
      success: true,
      fieldId: 'category',
      rawText: utterance,
      canonicalValue: 'st',
      displayLabelEn: 'ST (Scheduled Tribe)',
      displayLabelHi: 'अनुसूचित जनजाति (ST)',
      confidence: 0.95,
    };
  }

  return null;
}

/**
 * Universal dispatcher for a pending question ID
 */
export function normalizeAnswerForPendingQuestion(
  fieldId: string,
  utterance: string
): NormalizedFieldResult | null {
  switch (fieldId) {
    case 'state':
      return normalizeStateAnswer(utterance);
    case 'age':
      return normalizeAgeAnswer(utterance);
    case 'occupation':
      return normalizeOccupationAnswer(utterance);
    case 'incomeBracket':
      return normalizeIncomeAnswer(utterance);
    case 'category':
      return normalizeCategoryAnswer(utterance);
    default:
      return null;
  }
}
