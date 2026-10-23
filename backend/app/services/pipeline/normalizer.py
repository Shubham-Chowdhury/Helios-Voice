"""Backend Profile Voice Normalizer (normalizer.py)

Canonical normalizer for spoken and typed citizen profile responses across:
- State (all 36 Indian states and Union Territories)
- Age (numbers, English word numbers, Hindi word numbers)
- Occupation (farmers, students, artisans, vendors, laborers, seniors)
- Income brackets (BPL, below 1 lakh, 1-2.5 lakh, 2.5-5 lakh, above 5 lakh)
- Category (OBC, SC, ST, General with sensitive guard)
"""

import re
from typing import Any

ALL_INDIAN_STATES = {
    "andhra pradesh": "Andhra Pradesh",
    "andhra": "Andhra Pradesh",
    "आंध्र प्रदेश": "Andhra Pradesh",
    "arunachal pradesh": "Arunachal Pradesh",
    "arunachal": "Arunachal Pradesh",
    "अरुणाचल प्रदेश": "Arunachal Pradesh",
    "assam": "Assam",
    "asam": "Assam",
    "asom": "Assam",
    "असम": "Assam",
    "आसाम": "Assam",
    "bihar": "Bihar",
    "बिहार": "Bihar",
    "chhattisgarh": "Chhattisgarh",
    "छत्तीसगढ़": "Chhattisgarh",
    "goa": "Goa",
    "गोवा": "Goa",
    "gujarat": "Gujarat",
    "गुजरात": "Gujarat",
    "haryana": "Haryana",
    "हरियाणा": "Haryana",
    "himachal pradesh": "Himachal Pradesh",
    "himachal": "Himachal Pradesh",
    "हिमाचल प्रदेश": "Himachal Pradesh",
    "jharkhand": "Jharkhand",
    "झारखंड": "Jharkhand",
    "karnataka": "Karnataka",
    "कर्नाटक": "Karnataka",
    "kerala": "Kerala",
    "केरल": "Kerala",
    "madhya pradesh": "Madhya Pradesh",
    "mp": "Madhya Pradesh",
    "मध्य प्रदेश": "Madhya Pradesh",
    "maharashtra": "Maharashtra",
    "महाराष्ट्र": "Maharashtra",
    "manipur": "Manipur",
    "मणिपुर": "Manipur",
    "meghalaya": "Meghalaya",
    "मेघालय": "Meghalaya",
    "mizoram": "Mizoram",
    "मिजोरम": "Mizoram",
    "nagaland": "Nagaland",
    "नागालैंड": "Nagaland",
    "odisha": "Odisha",
    "orissa": "Odisha",
    "ओडिशा": "Odisha",
    "punjab": "Punjab",
    "पंजाब": "Punjab",
    "rajasthan": "Rajasthan",
    "राजस्थान": "Rajasthan",
    "sikkim": "Sikkim",
    "सिक्किम": "Sikkim",
    "tamil nadu": "Tamil Nadu",
    "तमिलनाडु": "Tamil Nadu",
    "telangana": "Telangana",
    "तेलंगाना": "Telangana",
    "tripura": "Tripura",
    "त्रिपुरा": "Tripura",
    "uttar pradesh": "Uttar Pradesh",
    "up": "Uttar Pradesh",
    "उत्तर प्रदेश": "Uttar Pradesh",
    "uttarakhand": "Uttarakhand",
    "उत्तराखंड": "Uttarakhand",
    "west bengal": "West Bengal",
    "पश्चिम बंगाल": "West Bengal",
    "bengal": "West Bengal",
    "delhi": "Delhi",
    "दिल्ली": "Delhi",
    "jammu and kashmir": "Jammu and Kashmir",
    "जम्मू और कश्मीर": "Jammu and Kashmir",
    "ladakh": "Ladakh",
    "लद्दाख": "Ladakh",
    "all india": "All India",
    "central": "All India",
    "केंद्रीय": "All India",
}

HINDI_AGE_NUMBERS = {
    "अठारह": 18, "उन्नीस": 19, "बीस": 20, "इक्कीस": 21, "बाईस": 22, "तेईस": 23,
    "चौबीस": 24, "पचीस": 25, "छब्बीस": 26, "सत्ताईस": 27, "अट्ठाईस": 28, "उनतीस": 29,
    "तीस": 30, "पैंतीस": 35, "चालीस": 40, "पैंतालीस": 45, "पचास": 50, "पचपन": 55,
    "साठ": 60, "बासठ": 62, "पैंसठ": 65, "सत्तर": 70, "पचहत्तर": 75, "अस्सी": 80,
}

WORD_AGE_NUMBERS = {
    "eighteen": 18, "nineteen": 19, "twenty": 20, "twenty one": 21, "twenty two": 22,
    "twenty three": 23, "twenty four": 24, "twenty five": 25, "twenty six": 26,
    "twenty seven": 27, "twenty eight": 28, "twenty nine": 29, "thirty": 30,
    "thirty five": 35, "forty": 40, "forty five": 45, "fifty": 50, "fifty five": 55,
    "sixty": 60, "sixty two": 62, "sixty five": 65, "seventy": 70,
}


def normalize_spoken_state(utterance: str) -> str | None:
    text = utterance.lower()
    for alias, canonical in ALL_INDIAN_STATES.items():
        pattern = rf"\b{re.escape(alias)}\b"
        if re.search(pattern, text) or alias in text:
            return canonical
    return None


def normalize_spoken_age(utterance: str) -> int | None:
    text = utterance.lower()
    # 1. Range match: "25 to 40", "25-40", "25 se 40" -> midpoint 32/33
    range_match = re.search(r"\b(\d{1,2})\s*(?:to|-|se|तक)\s*(\d{1,2})\b", text)
    if range_match:
        min_age = int(range_match.group(1))
        max_age = int(range_match.group(2))
        if 5 <= min_age < max_age <= 120:
            return round((min_age + max_age) / 2)

    # 2. Single digit match
    digit_match = re.search(r"\b(\d{1,3})\b", text)
    if digit_match:
        val = int(digit_match.group(1))
        if 1 <= val <= 120:
            return val

    # Sort descending by length so compound numbers like 'twenty five' match before 'twenty'
    for word, num in sorted(WORD_AGE_NUMBERS.items(), key=lambda x: len(x[0]), reverse=True):
        pattern = rf"\b{re.escape(word)}\b"
        if re.search(pattern, text):
            return num

    for word, num in sorted(HINDI_AGE_NUMBERS.items(), key=lambda x: len(x[0]), reverse=True):
        if word in text:
            return num

    return None


def normalize_spoken_occupation(utterance: str) -> str | None:
    text = utterance.lower()
    if any(k in text for k in ["farmer", "kisan", "cultivator", "kheti", "किसान", "काश्तकार"]):
        return "farmer"
    if any(k in text for k in ["student", "padhai", "college", "school", "विद्यार्थी", "छात्र"]):
        return "student"
    if any(k in text for k in ["artisan", "craftsperson", "bunakar", "कारीगर", "शिल्पकार"]):
        return "artisan_craftsperson"
    if any(k in text for k in ["shopkeeper", "dukaan", "vendor", "street vendor", "दुकानदार", "रेहड़ी"]):
        return "street_vendor_micro_entrepreneur"
    if any(k in text for k in ["laborer", "majdoor", "mazdoor", "daily wage", "मजदूर", "श्रमिक"]):
        return "agricultural_laborer"
    if any(k in text for k in ["unemployed", "jobless", "berojgar", "बेरोजगार"]):
        return "unemployed_jobseeker"
    if any(k in text for k in ["retired", "senior", "bujurg", "वृद्ध", "वरिष्ठ"]):
        return "retired_senior"
    return None


def normalize_spoken_income(utterance: str) -> str | None:
    text = utterance.lower()
    # 1. Check above 5 lakh FIRST before 5 lakh generic match
    if any(k in text for k in [
        "above 5", "above five", "more than 5", "greater than 5",
        "5 lakh se zyada", "5 lakh se adhik", "पांच लाख से अधिक", "पाँच लाख से अधिक",
        "6 lakh", "six lakh", "8 lakh", "10 lakh", "छह लाख", "दस लाख"
    ]):
        return "above_5_lakh"

    if any(k in text for k in ["bpl", "below poverty line", "गरीबी रेखा"]):
        return "below_1_lakh"
    if any(k in text for k in ["below 1 lakh", "under 1 lakh", "one lakh se kam", "ek lakh se kam", "१ लाख से कम"]):
        return "below_1_lakh"
    if any(k in text for k in ["two lakh", "2 lakh", "2.5 lakh", "दो लाख", "ढाई लाख"]):
        return "1_to_2_5_lakh"
    if any(k in text for k in [
        "about 5 lakh", "around 5 lakh", "approx 5 lakh", "लगभग 5 लाख",
        "three lakh", "3 lakh", "4 lakh", "5 lakh", "five lakh", "तीन लाख", "चार लाख", "पाँच लाख"
    ]):
        return "2_5_to_5_lakh"
    return None


def normalize_spoken_category(utterance: str) -> str | None:
    text = utterance.lower()
    if re.search(r"\b(general|open category|samanya)\b", text) or "सामान्य" in text:
        return "general"
    if re.search(r"\b(obc|other backward|pichhda)\b", text) or any(k in text for k in ["ओबीसी", "अन्य पिछड़ा", "पिछड़ा वर्ग"]):
        return "obc"
    if re.search(r"\b(sc|sc category|scheduled caste|schedule caste|dalit)\b", text) or "अनुसूचित जाति" in text:
        return "sc"
    if re.search(r"\b(st|st category|scheduled tribe|schedule tribe|adivasi)\b", text) or any(k in text for k in ["अनुसूचित जनजाति", "आदिवासी"]):
        return "st"
    return None
