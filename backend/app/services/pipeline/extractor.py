"""Demographic and Intent Extractor for Text Reports and Voice Transcripts."""

import re
from dataclasses import dataclass, field
from typing import Any

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
    "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
    "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir",
    "Ladakh", "All India",
]

# Hindi State Name mappings
HINDI_STATES_MAP = {
    "उत्तर प्रदेश": "Uttar Pradesh",
    "यूपी": "Uttar Pradesh",
    "महाराष्ट्र": "Maharashtra",
    "बिहार": "Bihar",
    "राजस्थान": "Rajasthan",
    "मध्य प्रदेश": "Madhya Pradesh",
    "एमपी": "Madhya Pradesh",
    "गुजरात": "Gujarat",
    "हरियाणा": "Haryana",
    "पंजाब": "Punjab",
    "कर्नाटक": "Karnataka",
    "तमिलनाडु": "Tamil Nadu",
    "पश्चिम बंगाल": "West Bengal",
    "दिल्ली": "Delhi",
    "उत्तराखंड": "Uttarakhand",
    "झारखंड": "Jharkhand",
    "छत्तीसगढ़": "Chhattisgarh",
    "असम": "Assam",
    "ओडिशा": "Odisha",
    "संपूर्ण भारत": "All India",
    "केंद्रीय": "All India",
}

OCCUPATION_MAP = {
    "farmer": "farmer",
    "kisan": "farmer",
    "किसान": "farmer",
    "खेती": "farmer",
    "काश्तकार": "farmer",
    "agriculture": "farmer",
    "student": "student",
    "chhatra": "student",
    "विद्यार्थी": "student",
    "छात्र": "student",
    "छात्रा": "student",
    "padhai": "student",
    "artisan": "artisan_craftsperson",
    "karigar": "artisan_craftsperson",
    "कारीगर": "artisan_craftsperson",
    "शिल्पकार": "artisan_craftsperson",
    "craftsman": "artisan_craftsperson",
    "vendor": "street_vendor_micro_entrepreneur",
    "shopkeeper": "street_vendor_micro_entrepreneur",
    "rehri": "street_vendor_micro_entrepreneur",
    "patri": "street_vendor_micro_entrepreneur",
    "दुकानदार": "street_vendor_micro_entrepreneur",
    "फेरीवाला": "street_vendor_micro_entrepreneur",
    "laborer": "agricultural_laborer",
    "labour": "agricultural_laborer",
    "majdoor": "agricultural_laborer",
    "mazdoor": "agricultural_laborer",
    "मजदूर": "agricultural_laborer",
    "श्रमिक": "agricultural_laborer",
    "unemployed": "unemployed_jobseeker",
    "jobseeker": "unemployed_jobseeker",
    "berojgar": "unemployed_jobseeker",
    "बेरोजगार": "unemployed_jobseeker",
    "senior": "retired_senior",
    "elderly": "retired_senior",
    "bujurg": "retired_senior",
    "बुजुर्ग": "retired_senior",
    "पेंशनर": "retired_senior",
}

CATEGORY_MAP = {
    "general": "general",
    "सामान्य": "general",
    "samanya": "general",
    "obc": "obc",
    "अन्य पिछड़ा वर्ग": "obc",
    "pichhda": "obc",
    "sc": "sc",
    "scheduled caste": "sc",
    "अनुसूचित जाति": "sc",
    "st": "st",
    "scheduled tribe": "st",
    "अनुसूचित जनजाति": "st",
    "adivasi": "st",
    "आदिवासी": "st",
}


@dataclass
class ExtractedReportData:
    demographics: dict[str, Any] = field(default_factory=dict)
    inquiry_type: str = "general"  # 'scheme_inquiry', 'profile_report', 'hybrid'
    scheme_keywords: list[str] = field(default_factory=list)
    clean_query: str = ""
    requires_rag: bool = False
    requires_matching: bool = False


def extract_from_text(text: str) -> ExtractedReportData:
    """Extract demographics, inquiry intent, and keywords from citizen input."""
    clean_text = text.strip()
    lower = clean_text.lower()
    demographics: dict[str, Any] = {}

    # 1. State extraction
    for state in INDIAN_STATES:
        if state.lower() in lower:
            demographics["state"] = state
            break
    if "state" not in demographics:
        for hi_name, en_name in HINDI_STATES_MAP.items():
            if hi_name in clean_text or hi_name.lower() in lower:
                demographics["state"] = en_name
                break

    # 2. Occupation extraction
    for key, val in OCCUPATION_MAP.items():
        if re.search(rf"\b{re.escape(key)}\b", lower, re.IGNORECASE) or key in clean_text:
            demographics["occupation"] = val
            break

    # 3. Age extraction
    # Look for "age 35", "35 years old", "35 वर्ष", "35 साल", "उम्र 35"
    age_match = (
        re.search(r"(?:age|उम्र|आयु)\s*(?:is|:)?\s*(\d{1,2})", lower)
        or re.search(r"(\d{1,2})\s*(?:years?|saal|साल|वर्ष)\s*(?:old)?", lower)
    )
    if age_match:
        try:
            val = int(age_match.group(1))
            if 5 <= val <= 110:
                demographics["age"] = val
        except ValueError:
            pass

    # 4. Income Bracket extraction
    if any(k in lower for k in ["bpl", "below poverty", "बीपीएल", "गरीबी रेखा", "50000", "80000", "below 1 lakh", "1 लाख से कम"]):
        demographics["income_bracket"] = "below_1_lakh"
    elif any(k in lower for k in ["1.5 lakh", "2 lakh", "1 to 2.5", "1 से 2.5"]):
        demographics["income_bracket"] = "1_to_2_5_lakh"
    elif any(k in lower for k in ["3 lakh", "4 lakh", "2.5 to 5", "2.5 से 5"]):
        demographics["income_bracket"] = "2_5_to_5_lakh"
    elif any(k in lower for k in ["6 lakh", "7 lakh", "5 to 8"]):
        demographics["income_bracket"] = "5_to_8_lakh"

    # 5. Social Category extraction
    for key, val in CATEGORY_MAP.items():
        if re.search(rf"\b{re.escape(key)}\b", lower, re.IGNORECASE) or key in clean_text:
            demographics["category"] = val
            break

    # 6. Intent Classification & RAG / Matching Requirements
    scheme_inquiry_markers = [
        "yojana", "yojna", "scheme", "benefit", "eligibility", "patrata", "subsidy",
        "grant", "paisa", "how to apply", "aavedan", "portal", "kist", "installment",
        "solar", "kisan", "pm-kisan", "ayushman", "pension", "card", "documents",
        "योजना", "लाभ", "पात्रता", "सब्सिडी", "आवेदन", "दस्तावेज़", "पैसा", "किस्त",
    ]
    has_scheme_query = any(m in lower or m in clean_text for m in scheme_inquiry_markers)
    has_demographics = len(demographics) >= 2 or ("occupation" in demographics or "age" in demographics)

    if has_scheme_query and has_demographics:
        inquiry_type = "hybrid"
        requires_rag = True
        requires_matching = True
    elif has_scheme_query:
        inquiry_type = "scheme_inquiry"
        requires_rag = True
        requires_matching = bool(demographics)
    elif has_demographics:
        inquiry_type = "profile_report"
        requires_rag = False  # Purposely skip RAG if input is purely demographic report
        requires_matching = True
    else:
        inquiry_type = "general"
        requires_rag = True  # Attempt search for any general welfare keywords
        requires_matching = False

    # Extract clean keywords
    words = re.findall(r"\b\w+\b", lower)
    keywords = [w for w in words if len(w) >= 3 and w not in {"the", "and", "for", "are", "what", "how", "with"}]

    return ExtractedReportData(
        demographics=demographics,
        inquiry_type=inquiry_type,
        scheme_keywords=keywords[:8],
        clean_query=clean_text,
        requires_rag=requires_rag,
        requires_matching=requires_matching,
    )
