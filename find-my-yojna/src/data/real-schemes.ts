/**
 * Find My Yojna — Authentic Welfare Schemes Dataset (real-schemes.ts)
 * 5 primary national welfare initiatives with complete bilingual metadata,
 * official .gov.in URLs, transparent eligibility rules, and document requirements.
 */

export interface SchemeItem {
  id: string;
  name: string;
  nameHi: string;
  category: 'Agriculture' | 'Healthcare' | 'Housing' | 'Energy' | 'Finance';
  categoryHi: string;
  ministry: string;
  ministryHi: string;
  benefitOneLine: string;
  benefitOneLineHi: string;
  benefits: string[];
  benefitsHi: string[];
  eligibility: string[];
  eligibilityHi: string[];
  documents: string[];
  documentsHi: string[];
  officialUrl: string;
  isPopular?: boolean;
  targetOccupations: string[];
  maxIncomeInr: number;
  minAge: number;
  maxAge: number;
  requiresBplOrScSt: boolean;
}

export const REAL_SCHEMES: SchemeItem[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    nameHi: 'प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)',
    category: 'Agriculture',
    categoryHi: 'कृषि',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    ministryHi: 'कृषि एवं किसान कल्याण मंत्रालय',
    benefitOneLine: 'Direct income support of ₹6,000 per year in three installments of ₹2,000 each.',
    benefitOneLineHi: 'सभी पात्र किसान परिवारों को प्रति वर्ष ₹6,000 की सीधी आर्थिक सहायता तीन किस्तों में।',
    benefits: [
      '₹6,000 per annum paid directly via Direct Benefit Transfer (DBT) into bank accounts',
      'Paid in three 4-monthly installments of ₹2,000 each',
      'Assists small and marginal farmers in purchasing farm inputs like seeds and fertilizer',
    ],
    benefitsHi: [
      'प्रत्यक्ष लाभ अंतरण (DBT) के माध्यम से प्रति वर्ष ₹6,000 सीधे बैंक खाते में',
      'प्रत्येक 4 माह में ₹2,000 की तीन समान किस्तों में भुगतान',
      'बीज, खाद और कृषि उपकरण खरीदने में किसानों को सहायता',
    ],
    eligibility: [
      'Small and marginal landholder farmer families with cultivable land in revenue records',
      'Citizen of India with valid landholding records (Khasra / Khatauni / RoR)',
      'Exclusions: Institutional landholders, constitutional post holders, income tax payers, and government servants',
    ],
    eligibilityHi: [
      'खेती योग्य भूमि रखने वाले सभी छोटे और सीमांत किसान परिवार',
      'भारत का नागरिक और वैध भूमि रिकॉर्ड (खसरा / खतौनी)',
      'अपवर्जन: आयकर दाता, संवैधानिक पद धारक और सरकारी कर्मचारी पात्र नहीं हैं',
    ],
    documents: [
      'Aadhaar Card (Mandatory and linked to bank account)',
      'Land Ownership Record (Khasra / Khatauni / RoR extract)',
      'Bank Account Passbook with IFSC Code',
      'Active mobile number linked to Aadhaar for e-KYC',
    ],
    documentsHi: [
      'आधार कार्ड (बैंक खाते से जुड़ा अनिवार्य)',
      'भूमि स्वामित्व अभिलेख (खसरा / खतौनी की प्रति)',
      'बैंक खाता पासबुक एवं आईएफएससी कोड',
      'ई-केवाईसी हेतु आधार से जुड़ा मोबाइल नंबर',
    ],
    officialUrl: 'https://pmkisan.gov.in',
    isPopular: true,
    targetOccupations: ['farmer'],
    maxIncomeInr: 400000,
    minAge: 18,
    maxAge: 100,
    requiresBplOrScSt: false,
  },
  {
    id: 'ayushman-bharat',
    name: 'Ayushman Bharat (PM-JAY)',
    nameHi: 'आयुष्मान भारत - प्रधानमंत्री जन आरोग्य योजना (पीएम-जय)',
    category: 'Healthcare',
    categoryHi: 'स्वास्थ्य',
    ministry: 'National Health Authority / Ministry of Health & Family Welfare',
    ministryHi: 'राष्ट्रीय स्वास्थ्य प्राधिकरण / स्वास्थ्य एवं परिवार कल्याण मंत्रालय',
    benefitOneLine: 'Cashless health insurance coverage up to ₹5,00,000 per family per year for hospital care.',
    benefitOneLineHi: 'अस्पताल में भर्ती व उपचार हेतु प्रति परिवार प्रति वर्ष ₹5,00,000 तक का कैशलेस स्वास्थ्य कवर।',
    benefits: [
      'Health cover of ₹5 Lakh per family per year for secondary and tertiary hospitalization',
      'Cashless and paperless access to medical care at over 27,000 empaneled hospitals nationwide',
      'Covers pre-hospitalization (3 days) and post-hospitalization (15 days) diagnostics and medicines',
      'Universal coverage for all senior citizens aged 70 years and above under Ayushman Vay Vandana card',
    ],
    benefitsHi: [
      'द्वितीयक और तृतीयक अस्पताल उपचार हेतु प्रति परिवार प्रति वर्ष ₹5 लाख का कवर',
      'देशभर के 27,000 से अधिक सूचीबद्ध सरकारी और निजी अस्पतालों में कैशलेस इलाज',
      'अस्पताल में भर्ती होने से 3 दिन पहले और 15 दिन बाद तक की दवाएं और जांचें शामिल',
      '70 वर्ष और उससे अधिक आयु के सभी वरिष्ठ नागरिकों को आय सीमा के बिना कवर',
    ],
    eligibility: [
      'Households identified in Socio-Economic Caste Census (SECC 2011) deprivation criteria',
      'Active NFSA Ration Card holders and eligible low-income households',
      'All Indian senior citizens aged 70 years and older regardless of income',
    ],
    eligibilityHi: [
      'सामाजिक-आर्थिक जाति जनगणना (SECC 2011) की वंचित श्रेणी में सूचीबद्ध परिवार',
      'सक्रिय राशन कार्ड धारक एवं आर्थिक रूप से कमजोर परिवार',
      '70 वर्ष या उससे अधिक आयु के सभी भारतीय वरिष्ठ नागरिक',
    ],
    documents: [
      'Aadhaar Card of all family members to be enrolled',
      'Ration Card or State Family ID Document',
      'Proof of Residence (Electricity bill, Voter ID, or Domicile Certificate)',
      'Active mobile number',
    ],
    documentsHi: [
      'परिवार के सभी सदस्यों का आधार कार्ड',
      'राशन कार्ड या राज्य परिवार पहचान पत्र',
      'निवास प्रमाण पत्र (बिजली बिल, मतदाता पहचान पत्र आदि)',
      'सक्रिय मोबाइल नंबर',
    ],
    officialUrl: 'https://pmjay.gov.in',
    isPopular: true,
    targetOccupations: ['farmer', 'laborer', 'small_business', 'salaried', 'homemaker', 'student', 'unemployed'],
    maxIncomeInr: 250000,
    minAge: 0,
    maxAge: 120,
    requiresBplOrScSt: true,
  },
  {
    id: 'pm-awas-yojana',
    name: 'Pradhan Mantri Awas Yojana (PMAY)',
    nameHi: 'प्रधानमंत्री आवास योजना (पीएमएवाई)',
    category: 'Housing',
    categoryHi: 'आवास',
    ministry: 'Ministry of Rural Development / Housing & Urban Affairs',
    ministryHi: 'ग्रामीण विकास मंत्रालय / आवास एवं शहरी कार्य मंत्रालय',
    benefitOneLine: 'Financial grant up to ₹1,20,000 to ₹1,30,000 for constructing a permanent pucca house.',
    benefitOneLineHi: 'पक्के मकान के निर्माण हेतु ₹1,20,000 से ₹1,30,000 तक की सीधी सरकारी वित्तीय सहायता।',
    benefits: [
      'Direct grant of ₹1.20 Lakh in plain areas and ₹1.30 Lakh in hilly/difficult/northeastern states',
      'Additional 90-95 days of unskilled wage labor support under MGNREGS (approx. ₹20,000-₹25,000)',
      'Assistance of ₹12,000 for toilet construction under Swachh Bharat Mission',
      'Free electricity (Saubhagya) and LPG connection (Ujjwala) convergence',
    ],
    benefitsHi: [
      'मैदानी क्षेत्रों में ₹1.20 लाख तथा पहाड़ी व दुर्गम क्षेत्रों में ₹1.30 लाख का प्रत्यक्ष अनुदान',
      'मनरेगा के तहत 90-95 दिनों की मजदूरी सहायता (लगभग ₹20,000-₹25,000)',
      'स्वच्छ भारत मिशन के तहत शौचालय निर्माण के लिए ₹12,000 की अतिरिक्त सहायता',
      'मुफ्त बिजली और एलपीजी गैस कनेक्शन का समन्वय',
    ],
    eligibility: [
      'Homeless families or households living in kutcha/dilapidated houses with 0, 1, or 2 rooms',
      'Family must not own a permanent pucca house anywhere in India',
      'Household income under ₹3 Lakh per annum (EWS category)',
    ],
    eligibilityHi: [
      'कच्चे या जर्जर मकानों में रहने वाले अथवा बेघर परिवार',
      'परिवार के किसी भी सदस्य के नाम पूरे भारत में कोई पक्का मकान नहीं होना चाहिए',
      'वार्षिक पारिवारिक आय ₹3 लाख से कम (EWS श्रेणी)',
    ],
    documents: [
      'Aadhaar Card of applicant and adult household members',
      'Bank Account Passbook (Aadhaar linked)',
      'MGNREGA Job Card (for rural applicants)',
      'Affidavit stating that the family does not own a pucca house',
    ],
    documentsHi: [
      'आवेदक और परिवार के वयस्क सदस्यों का आधार कार्ड',
      'बैंक खाता पासबुक (आधार से जुड़ा हुआ)',
      'मनरेगा जॉब कार्ड (ग्रामीण आवेदकों के लिए)',
      'पक्का मकान न होने का शपथ पत्र',
    ],
    officialUrl: 'https://pmaymis.gov.in',
    isPopular: false,
    targetOccupations: ['farmer', 'laborer', 'small_business', 'homemaker', 'unemployed'],
    maxIncomeInr: 300000,
    minAge: 18,
    maxAge: 100,
    requiresBplOrScSt: true,
  },
  {
    id: 'pm-ujjwala-yojana',
    name: 'Pradhan Mantri Ujjwala Yojana (PMUY)',
    nameHi: 'प्रधानमंत्री उज्ज्वला योजना (पीएमयूवाई)',
    category: 'Energy',
    categoryHi: 'ऊर्जा',
    ministry: 'Ministry of Petroleum & Natural Gas',
    ministryHi: 'पेट्रोलियम एवं प्राकृतिक गैस मंत्रालय',
    benefitOneLine: 'Free deposit-free LPG gas connection with cylinder, regulator, safety hose, and first refill + stove.',
    benefitOneLineHi: 'गरीब परिवारों की महिलाओं को निःशुल्क एलपीजी गैस कनेक्शन, पहला भरा हुआ सिलेंडर और चूल्हा।',
    benefits: [
      'Deposit-free LPG cylinder connection with complete security waiver worth ₹1,600',
      'First LPG refill cylinder and double-burner stove provided free of cost',
      'Targeted government subsidy of ₹300 per 14.2 kg cylinder for up to 12 refills per year',
    ],
    benefitsHi: [
      '₹1,600 की सुरक्षा राशि छूट के साथ निःशुल्क एलपीजी कनेक्शन',
      'पहला भरा हुआ गैस सिलेंडर और दो बर्नर वाला गैस चूल्हा पूरी तरह मुफ्त',
      'प्रति वर्ष 12 सिलेंडरों तक प्रति सिलेंडर ₹300 की लक्षित सब्सिडी सीधे बैंक खाते में',
    ],
    eligibility: [
      'Applicant must be an adult woman (aged 18 years or older)',
      'Belongs to a BPL household, SC/ST, PMAY beneficiary, or Antyodaya Anna Yojana (AAY)',
      'No other LPG connection must exist in the applicant household',
    ],
    eligibilityHi: [
      'आवेदक का 18 वर्ष या उससे अधिक आयु की महिला होना अनिवार्य',
      'बीपीएल परिवार, एससी/एसटी, पीएमएवाई लाभार्थी अथवा अंत्योदय अन्न योजना के अंतर्गत होना',
      'परिवार में पहले से कोई अन्य एलपीजी गैस कनेक्शन नहीं होना चाहिए',
    ],
    documents: [
      'Aadhaar Card of the woman applicant (Proof of Identity & Address)',
      'Aadhaar of all adult family members residing in the same household',
      'Ration Card / 14-Point BPL Declaration Form',
      'Bank Account Number and IFSC Code',
    ],
    documentsHi: [
      'महिला आवेदक का आधार कार्ड (पहचान व निवास प्रमाण)',
      'एक ही घर में रहने वाले सभी वयस्क पारिवारिक सदस्यों का आधार कार्ड',
      'राशन कार्ड अथवा 14-सूत्रीय बीपीएल घोषणा पत्र',
      'बैंक खाता संख्या एवं आईएफएससी कोड',
    ],
    officialUrl: 'https://pmuy.gov.in',
    isPopular: false,
    targetOccupations: ['farmer', 'laborer', 'small_business', 'homemaker', 'unemployed'],
    maxIncomeInr: 200000,
    minAge: 18,
    maxAge: 100,
    requiresBplOrScSt: true,
  },
  {
    id: 'pm-mudra-yojana',
    name: 'Pradhan Mantri Mudra Yojana (PMMY)',
    nameHi: 'प्रधानमंत्री मुद्रा योजना (पीएमएमवाई)',
    category: 'Finance',
    categoryHi: 'वित्त',
    ministry: 'Department of Financial Services / Ministry of Finance',
    ministryHi: 'वित्तीय सेवाएं विभाग / वित्त मंत्रालय',
    benefitOneLine: 'Collateral-free business credit up to ₹10,00,000 for small and micro enterprises.',
    benefitOneLineHi: 'लघु व सूक्ष्म व्यापारियों एवं उद्यमियों को बिना गारंटी ₹10 लाख तक का व्यवसाय ऋण।',
    benefits: [
      'Collateral-free and third-party guarantee-free business credit',
      'Three progressive categories: Shishu (up to ₹50,000), Kishore (₹50,001 to ₹5 Lakh), Tarun (₹5 Lakh to ₹10 Lakh)',
      'Zero processing fee for Shishu and Kishore loans at public sector banks',
      'Mudra Debit Card provided for hassle-free working capital withdrawals',
    ],
    benefitsHi: [
      'बिना किसी संपत्ति गारंटी अथवा थर्ड-पार्टी गारंटी के ऋण',
      'तीन श्रेणियां: शिशु (₹50,000 तक), किशोर (₹50,001 से ₹5 लाख), तरुण (₹5 लाख से ₹10 लाख)',
      'शिशु और किशोर ऋणों के लिए शून्य प्रोसेसिंग शुल्क',
      'कार्यशील पूंजी आहरण हेतु मुद्रा डेबिट कार्ड की सुविधा',
    ],
    eligibility: [
      'Any Indian citizen with an actionable business plan for non-farm income-generating activity',
      'Eligible sectors: Small shopkeepers, artisans, food processors, repair shops, service units, transport operators',
      'Applicant must not have defaulted on any loan with any bank or financial institution',
    ],
    eligibilityHi: [
      'गैर-कृषि आय सृजन गतिविधियों के लिए व्यापार योजना रखने वाला कोई भी भारतीय नागरिक',
      'दुकानदार, फल/सब्जी विक्रेता, कारीगर, मरम्मत कार्यशाला, लघु निर्माता एवं सेवा प्रदाता',
      'आवेदक किसी भी बैंक या वित्तीय संस्थान में ऋण चूककर्ता (डिफॉल्टर) नहीं होना चाहिए',
    ],
    documents: [
      'Identity Proof (Voter ID / PAN Card / Aadhaar / Driving License)',
      'Proof of Residence (Electricity Bill / Telephone Bill / Domicile)',
      'Business Registration / Shop Establishment Act License / Udyam Certificate',
      'Quotation of machinery/items to be purchased',
      'Bank statement for the past 6 months',
    ],
    documentsHi: [
      'पहचान प्रमाण (मतदाता पहचान पत्र / पैन कार्ड / आधार कार्ड)',
      'निवास प्रमाण पत्र (बिजली बिल / टेलीफोन बिल / राशन कार्ड)',
      'व्यवसाय पंजीकरण प्रमाण / उद्यम पंजीकरण / दुकान स्थापना प्रमाण',
      'खरीदे जाने वाले उपकरणों या सामान का कोटेशन',
      'पिछले 6 महीनों का बैंक खाता विवरण (स्टेटमेंट)',
    ],
    officialUrl: 'https://www.mudra.org.in',
    isPopular: false,
    targetOccupations: ['small_business', 'farmer', 'laborer', 'salaried'],
    maxIncomeInr: 1500000,
    minAge: 18,
    maxAge: 65,
    requiresBplOrScSt: false,
  },
];

export const INDIAN_STATES = [
  'All States',
  'Maharashtra',
  'Uttar Pradesh',
  'Bihar',
  'Karnataka',
  'Tamil Nadu',
  'Rajasthan',
  'Madhya Pradesh',
  'Odisha',
  'Gujarat',
  'West Bengal',
  'Punjab',
  'Haryana',
  'Kerala',
];
