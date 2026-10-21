"""Generator for 50+ Curated, Verifiable Indian Government Welfare Schemes."""

import json
from pathlib import Path

SCHEMES = [
    # 1. Agriculture & Farming
    {
        "id": "pm-kisan",
        "slug": "pm-kisan-samman-nidhi",
        "name": "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
        "nameHi": "प्रधानमंत्री किसान सम्मान निधि (पीएम-किसान)",
        "category": "Agriculture",
        "categoryHi": "कृषि",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare",
        "benefitOneLine": "Direct income support of ₹6,000 per year in three equal installments of ₹2,000.",
        "benefitOneLineHi": "प्रति वर्ष ₹6,000 की सीधी आर्थिक सहायता तीन समान किस्तों में सीधे बैंक खाते में।",
        "benefits": [
            "₹6,000 per year DBT transfer directly into Aadhaar-seeded bank account",
            "Paid in three 4-monthly installments of ₹2,000 each",
            "Provides liquidity for purchase of seeds, fertilizers, and farm equipment"
        ],
        "eligibility": [
            "Small and marginal farmer families with cultivable land in revenue records",
            "Citizen of India with valid landholding records (Khasra / Khatauni / RoR)",
            "Exclusions: Institutional landholders, constitutional post holders, income tax payers, and government servants"
        ],
        "documents": [
            "Aadhaar Card (linked to bank account)",
            "Land Ownership Record (Khasra / Khatauni / RoR extract)",
            "Bank Account Passbook with IFSC Code",
            "Active mobile number linked to Aadhaar for e-KYC"
        ],
        "officialUrl": "https://pmkisan.gov.in",
        "targetOccupations": ["farmer", "smallholder_farmer", "agricultural_laborer"],
        "maxIncomeInr": 500000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmfby",
        "slug": "pradhan-mantri-fasal-bima-yojana",
        "name": "PMFBY (Pradhan Mantri Fasal Bima Yojana)",
        "nameHi": "प्रधानमंत्री फसल बीमा योजना",
        "category": "Agriculture",
        "categoryHi": "कृषि",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare",
        "benefitOneLine": "Comprehensive crop insurance against non-preventable natural risks at minimal premium (1.5% - 2%).",
        "benefitOneLineHi": "प्राकृतिक आपदाओं से फसल नुकसान पर न्यूनतम प्रीमियम (1.5%-2%) पर व्यापक फसल बीमा सुरक्षा।",
        "benefits": [
            "Comprehensive risk coverage from pre-sowing to post-harvest loss",
            "Farmer premium capped at 2% for Kharif crops, 1.5% for Rabi, and 5% for commercial/horticultural crops",
            "Direct claim settlement via National Crop Insurance Portal into farmer bank accounts"
        ],
        "eligibility": [
            "All farmers growing notified crops in notified areas including sharecroppers and tenant farmers",
            "Must have insurable interest in the notified crop"
        ],
        "documents": [
            "Aadhaar Card",
            "Land Ownership Record / Tenancy Agreement",
            "Sowing Certificate issued by Patwari / Village Revenue Officer",
            "Bank Passbook copy"
        ],
        "officialUrl": "https://pmfby.gov.in",
        "targetOccupations": ["farmer", "smallholder_farmer", "agricultural_laborer"],
        "maxIncomeInr": 1000000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "kcc",
        "slug": "kisan-credit-card-scheme",
        "name": "Kisan Credit Card (KCC) Scheme",
        "nameHi": "किसान क्रेडिट कार्ड (केसीसी) योजना",
        "category": "Agriculture",
        "categoryHi": "कृषि",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare / RBI",
        "benefitOneLine": "Short-term institutional credit up to ₹3,00,000 at concessional interest rate of 4% per annum.",
        "benefitOneLineHi": "वार्षिक 4% की रियायती ब्याज दर पर ₹3,00,000 तक का सस्ता कृषि ऋण।",
        "benefits": [
            "Subsidized interest rate of 7% with an additional 3% prompt repayment incentive (effective 4%)",
            "Collateral-free loan limit up to ₹1,60,000",
            "ATM-enabled RuPay debit card for easy withdrawal"
        ],
        "eligibility": [
            "Individual farmers, joint cultivators, tenant farmers, oral lessees, and sharecroppers",
            "Self Help Groups (SHGs) or Joint Liability Groups (JLGs) of farmers"
        ],
        "documents": [
            "Duly filled KCC application form",
            "Identity and Address proof (Aadhaar / Voter ID)",
            "Land cultivation record / RoR extract",
            "Passport size photograph"
        ],
        "officialUrl": "https://agricoop.nic.in",
        "targetOccupations": ["farmer", "smallholder_farmer"],
        "maxIncomeInr": 1200000,
        "minAge": 18,
        "maxAge": 75,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmksy",
        "slug": "pradhan-mantri-krishi-sinchayee-yojana",
        "name": "PMKSY (Per Drop More Crop - Micro Irrigation)",
        "nameHi": "प्रधानमंत्री कृषि सिंचाई योजना (प्रति बूंद अधिक फसल)",
        "category": "Agriculture",
        "categoryHi": "कृषि",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare",
        "benefitOneLine": "Up to 55% subsidy for small/marginal farmers for installing drip and sprinkler irrigation systems.",
        "benefitOneLineHi": "ड्रिप और स्प्रिंकलर सिंचाई प्रणाली लगाने हेतु छोटे/सीमांत किसानों को 55% तक सब्सिडी।",
        "benefits": [
            "55% financial assistance for small and marginal farmers",
            "45% financial assistance for other farmers",
            "Saves 40-50% water and enhances crop productivity by 30-40%"
        ],
        "eligibility": [
            "All landholder farmers with assured water source for irrigation",
            "Members of cooperative farming societies, SHGs, and FPOs"
        ],
        "documents": [
            "Aadhaar Card",
            "Land Title Deed / Jamabandi / 7/12 extract",
            "Water and power availability certificate",
            "Bank account details"
        ],
        "officialUrl": "https://pmksy.gov.in",
        "targetOccupations": ["farmer", "smallholder_farmer"],
        "maxIncomeInr": 800000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pkvy",
        "slug": "paramparagat-krishi-vikas-yojana",
        "name": "PKVY (Paramparagat Krishi Vikas Yojana - Organic Farming)",
        "nameHi": "परम्परागत कृषि विकास योजना (जैविक खेती)",
        "category": "Agriculture",
        "categoryHi": "कृषि",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare",
        "benefitOneLine": "Financial assistance of ₹50,000 per hectare for 3 years for cluster-based organic farming.",
        "benefitOneLineHi": "क्लस्टर आधारित जैविक खेती को अपनाने हेतु प्रति हेक्टेयर ₹50,000 की 3 वर्षीय वित्तीय सहायता।",
        "benefits": [
            "₹31,000/ha provided directly for organic inputs (bio-fertilizers, vermicompost, botanical extracts)",
            "₹8,800/ha for value addition, packaging, and marketing",
            "Free PGS-India organic certification"
        ],
        "eligibility": [
            "Farmers forming a cluster of 20 or more farmers with a total of 50 acres (20 hectares)",
            "Willing to practice 100% chemical-free organic farming"
        ],
        "documents": [
            "Aadhaar Card",
            "Land ownership revenue records",
            "Group formation deed / resolution",
            "Bank account details"
        ],
        "officialUrl": "https://pgsindia-ncof.gov.in",
        "targetOccupations": ["farmer", "smallholder_farmer"],
        "maxIncomeInr": 800000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 2. Healthcare & Wellness
    {
        "id": "ayushman-bharat",
        "slug": "ayushman-bharat-pm-jay",
        "name": "Ayushman Bharat (PM-JAY)",
        "nameHi": "आयुष्मान भारत - प्रधानमंत्री जन आरोग्य योजना (पीएम-जय)",
        "category": "Healthcare",
        "categoryHi": "स्वास्थ्य",
        "jurisdiction": "central",
        "ministry": "National Health Authority / Ministry of Health & Family Welfare",
        "benefitOneLine": "Cashless health insurance coverage up to ₹5,00,000 per family per year for secondary and tertiary hospitalization.",
        "benefitOneLineHi": "अस्पताल में भर्ती व उपचार हेतु प्रति परिवार प्रति वर्ष ₹5,00,000 तक का कैशलेस स्वास्थ्य बीमा कवर।",
        "benefits": [
            "₹5,00,000 cashless cover per family per year across 27,000+ empaneled hospitals nationwide",
            "Covers 1,949 medical procedures including surgeries, oncology, cardiology, and ICU care",
            "No restriction on family size, age, or gender; pre-existing diseases covered from day one",
            "All senior citizens aged 70+ eligible under Ayushman Vay Vandana card regardless of income"
        ],
        "eligibility": [
            "Deprived rural households and identified occupational urban worker categories under SECC 2011",
            "Holders of Antyodaya / BPL ration cards",
            "All Indian senior citizens aged 70 years and above"
        ],
        "documents": [
            "Aadhaar Card (Mandatory)",
            "Ration Card or PM-JAY eligibility letter",
            "Active mobile number"
        ],
        "officialUrl": "https://pmjay.gov.in",
        "targetOccupations": ["farmer", "agricultural_laborer", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "gig_worker", "unemployed_jobseeker", "retired_senior"],
        "maxIncomeInr": 300000,
        "minAge": 0,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-abhim",
        "slug": "pm-ayushman-bharat-health-infrastructure-mission",
        "name": "PM-ABHIM (Health Infrastructure Mission)",
        "nameHi": "पीएम आयुष्मान भारत स्वास्थ्य अवसंरचना मिशन",
        "category": "Healthcare",
        "categoryHi": "स्वास्थ्य",
        "jurisdiction": "central",
        "ministry": "Ministry of Health & Family Welfare",
        "benefitOneLine": "Free diagnostic tests and primary healthcare at modernized Ayushman Arogya Mandirs.",
        "benefitOneLineHi": "आयुष्मान आरोग्य मंदिरों में 63+ निःशुल्क जांचें और आवश्यक दवाइयां।",
        "benefits": [
            "Access to free essential drugs and 63+ laboratory tests in rural and urban clinics",
            "Comprehensive primary healthcare including NCD screening (diabetes, hypertension, cancer)",
            "Tele-consultation with specialist doctors via eSanjeevani"
        ],
        "eligibility": [
            "All citizens of India residing in rural and urban areas",
            "No income cap or category restrictions for primary care access"
        ],
        "documents": [
            "Ayushman Bharat Health Account (ABHA) Card or Aadhaar Card"
        ],
        "officialUrl": "https://abhim.mohfw.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2000000,
        "minAge": 0,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "jssk",
        "slug": "janani-shishu-suraksha-karyakram",
        "name": "JSSK (Janani Shishu Suraksha Karyakram)",
        "nameHi": "जननी शिशु सुरक्षा कार्यक्रम (जेएसएसके)",
        "category": "Healthcare",
        "categoryHi": "स्वास्थ्य",
        "jurisdiction": "central",
        "ministry": "Ministry of Health & Family Welfare",
        "benefitOneLine": "100% free institutional delivery, C-section, medicines, diagnostics, and diet for pregnant women.",
        "benefitOneLineHi": "गर्भवती महिलाओं और नवजात शिशुओं के लिए पूर्णतः निःशुल्क संस्थागत प्रसव, दवाएं, जांच और भोजन।",
        "benefits": [
            "Zero out-of-pocket expenses for normal and caesarean delivery in government health institutions",
            "Free drugs, consumables, and diagnostic tests throughout pregnancy and delivery",
            "Free transport from home to hospital, inter-facility transfer, and drop back home",
            "Free treatment for sick infants up to 1 year of age"
        ],
        "eligibility": [
            "All pregnant women delivering in public health facilities",
            "All sick neonates/infants up to 1 year accessing government healthcare"
        ],
        "documents": [
            "Mother and Child Protection (MCP) Card",
            "Aadhaar Card (for identity verification)"
        ],
        "officialUrl": "https://nhm.gov.in",
        "targetOccupations": ["homemaker", "all"],
        "maxIncomeInr": 2000000,
        "minAge": 18,
        "maxAge": 45,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-dialysis",
        "slug": "pradhan-mantri-national-dialysis-programme",
        "name": "Pradhan Mantri National Dialysis Programme (PMNDP)",
        "nameHi": "प्रधानमंत्री राष्ट्रीय डायलिसिस कार्यक्रम",
        "category": "Healthcare",
        "categoryHi": "स्वास्थ्य",
        "jurisdiction": "central",
        "ministry": "Ministry of Health & Family Welfare",
        "benefitOneLine": "100% free hemodialysis and peritoneal dialysis services for BPL kidney patients at district hospitals.",
        "benefitOneLineHi": "जिला अस्पतालों में बीपीएल गुर्दा रोगियों के लिए 100% निःशुल्क हीमोडायलिसिस सेवा।",
        "benefits": [
            "Completely cashless dialysis treatment for Below Poverty Line (BPL) families",
            "Subsidized treatment rates for non-BPL patients",
            "Access to trained nephrology nurses and sterile dialysis machines locally"
        ],
        "eligibility": [
            "Patients suffering from End-Stage Renal Disease (ESRD) requiring ongoing dialysis",
            "BPL ration card holders get completely free service"
        ],
        "documents": [
            "Medical Prescription / Nephrologist Referral",
            "BPL Ration Card or Income Certificate",
            "Aadhaar Card"
        ],
        "officialUrl": "https://nhm.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 250000,
        "minAge": 5,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "rbsk",
        "slug": "rashtriya-bal-swasthya-karyakram",
        "name": "RBSK (Rashtriya Bal Swasthya Karyakram)",
        "nameHi": "राष्ट्रीय बाल स्वास्थ्य कार्यक्रम (आरबीएसके)",
        "category": "Healthcare",
        "categoryHi": "स्वास्थ्य",
        "jurisdiction": "central",
        "ministry": "Ministry of Health & Family Welfare",
        "benefitOneLine": "Free screening and tertiary medical treatment for children from 0 to 18 years for 30 common health conditions.",
        "benefitOneLineHi": "0 से 18 वर्ष के बच्चों के लिए 30 स्वास्थ्य समस्याओं (4Ds) की निःशुल्क जांच और संपूर्ण उपचार।",
        "benefits": [
            "Covers Defects at birth, Diseases, Deficiencies, and Development delays including disabilities (4Ds)",
            "Free surgical interventions including congenital heart surgery, cleft lip repair, and clubfoot",
            "Screening conducted at Anganwadi centers and government schools"
        ],
        "eligibility": [
            "All children aged 0 to 18 years enrolled in Anganwadi centers or Government/Government-aided schools"
        ],
        "documents": [
            "School ID or Anganwadi enrollment record",
            "Birth Certificate or Aadhaar Card",
            "Parent's ID proof"
        ],
        "officialUrl": "https://rbsk.gov.in",
        "targetOccupations": ["student", "all"],
        "maxIncomeInr": 2000000,
        "minAge": 0,
        "maxAge": 18,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 3. Housing & Basic Services
    {
        "id": "pmay-g",
        "slug": "pradhan-mantri-awaas-yojana-gramin",
        "name": "PMAY-G (Pradhan Mantri Awaas Yojana - Gramin)",
        "nameHi": "प्रधानमंत्री आवास योजना - ग्रामीण",
        "category": "Housing",
        "categoryHi": "आवास",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development",
        "benefitOneLine": "Financial grant of ₹1,20,000 (plains) to ₹1,30,000 (hilly/NE) for constructing a pucca house.",
        "benefitOneLineHi": "पक्का मकान बनाने हेतु मैदानी क्षेत्रों में ₹1,20,000 और दुर्गम क्षेत्रों में ₹1,30,000 की सीधी सहायता।",
        "benefits": [
            "₹1,20,000 unit grant in plains; ₹1,30,000 in hilly/difficult/northeastern states",
            "Additional 90/95 days of unskilled labor wages under MGNREGA (~₹25,000)",
            "₹12,000 financial support for toilet construction under Swachh Bharat Mission (SBM-G)",
            "Free LPG connection under PM Ujjwala Yojana"
        ],
        "eligibility": [
            "Rural families who are houseless or living in kutcha/dilapidated houses according to SECC 2011 list",
            "Must not own a motorized vehicle, agricultural equipment over 50k, or government employment"
        ],
        "documents": [
            "Aadhaar Card of all family members",
            "MGNREGA Job Card Number",
            "Bank Account Passbook (DBT-enabled)",
            "Consent form for geotagging of house construction"
        ],
        "officialUrl": "https://pmayg.nic.in",
        "targetOccupations": ["farmer", "agricultural_laborer", "artisan_craftsperson", "unemployed_jobseeker"],
        "maxIncomeInr": 250000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmay-u",
        "slug": "pradhan-mantri-awas-yojana-urban-2-0",
        "name": "PMAY-U 2.0 (Pradhan Mantri Awas Yojana - Urban)",
        "nameHi": "प्रधानमंत्री आवास योजना - शहरी 2.0",
        "category": "Housing",
        "categoryHi": "आवास",
        "jurisdiction": "central",
        "ministry": "Ministry of Housing & Urban Affairs",
        "benefitOneLine": "Interest subsidy up to ₹1,80,000 or direct construction subsidy of ₹2,50,000 for urban poor/EWS.",
        "benefitOneLineHi": "शहरी निर्धनों व ईडब्ल्यूएस परिवारों के लिए ₹2,50,000 तक की मकान निर्माण सहायता।",
        "benefits": [
            "Up to ₹2.5 Lakh subsidy for Beneficiary-led Construction (BLC)",
            "4% interest subvention on home loans up to ₹25 Lakh under Interest Subsidy Scheme (ISS)",
            "House ownership registered in the name of the female head or jointly"
        ],
        "eligibility": [
            "Urban families belonging to Economically Weaker Section (annual income < ₹3 Lakh) or LIG (₹3-6 Lakh)",
            "Family must not own a pucca house anywhere in India"
        ],
        "documents": [
            "Aadhaar Card and Voter ID",
            "Income Certificate or Form 16 / Salary Slips",
            "Land ownership papers or rent agreement in statutory town",
            "Affidavit stating no pucca house is owned in India"
        ],
        "officialUrl": "https://pmaymis.gov.in",
        "targetOccupations": ["street_vendor_micro_entrepreneur", "gig_worker", "salaried_employee", "unemployed_jobseeker"],
        "maxIncomeInr": 600000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-surya-ghar",
        "slug": "pm-surya-ghar-muft-bijli-yojana",
        "name": "PM Surya Ghar: Muft Bijli Yojana",
        "nameHi": "पीएम सूर्य घर: मुफ्त बिजली योजना",
        "category": "Energy",
        "categoryHi": "ऊर्जा",
        "jurisdiction": "central",
        "ministry": "Ministry of New and Renewable Energy",
        "benefitOneLine": "Central subsidy up to ₹78,000 for installing rooftop solar panels, providing up to 300 units free electricity monthly.",
        "benefitOneLineHi": "छत पर सोलर पैनल लगाने हेतु ₹78,000 तक की सीधी सब्सिडी और प्रतिमाह 300 यूनिट तक मुफ्त बिजली।",
        "benefits": [
            "₹30,000 subsidy for 1 kW system; ₹60,000 for 2 kW; ₹78,000 for 3 kW and above systems",
            "Reduces domestic electricity bill to zero or earns revenue by exporting excess power to DISCOM",
            "Low-interest collateral-free bank loans available at ~7% for remaining cost"
        ],
        "eligibility": [
            "Residential Indian citizen households with suitable roof space and active grid electricity connection",
            "Consumer electricity connection must be in applicant's name"
        ],
        "documents": [
            "Latest Electricity Bill (CA/Consumer Number)",
            "Aadhaar Card",
            "Bank Account Passbook (for direct subsidy deposit)",
            "Photograph of rooftop area"
        ],
        "officialUrl": "https://pmsuryaghar.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 1500000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "jal-jeevan-mission",
        "slug": "jal-jeevan-mission-har-ghar-jal",
        "name": "Jal Jeevan Mission (Har Ghar Jal)",
        "nameHi": "जल जीवन मिशन - हर घर जल",
        "category": "Housing",
        "categoryHi": "मूलभूत सेवाएं",
        "jurisdiction": "central",
        "ministry": "Ministry of Jal Shakti",
        "benefitOneLine": "Free functional household tap connection providing 55 liters per capita per day potable drinking water.",
        "benefitOneLineHi": "प्रत्येक ग्रामीण परिवार को 55 लीटर प्रति व्यक्ति प्रतिदिन स्वच्छ पेयजल का नल कनेक्शन।",
        "benefits": [
            "Assured safe and treated potable tap water supply to every rural home",
            "Eliminates water collection drudgery for women and girls",
            "Continuous water quality monitoring by Village Water and Sanitation Committees (VWSC)"
        ],
        "eligibility": [
            "All rural households in certified villages across India without functional tap connection"
        ],
        "documents": [
            "Aadhaar Card",
            "Village residence proof / Ration Card"
        ],
        "officialUrl": "https://jaljeevanmission.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2000000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-ujjwala",
        "slug": "pradhan-mantri-ujjwala-yojana-2-0",
        "name": "PM Ujjwala Yojana 2.0 (PMUY)",
        "nameHi": "प्रधानमंत्री उज्ज्वला योजना 2.0 (पीएमयूवाई)",
        "category": "Energy",
        "categoryHi": "ऊर्जा",
        "jurisdiction": "central",
        "ministry": "Ministry of Petroleum & Natural Gas",
        "benefitOneLine": "Free LPG connection with free first refill, stove, and ₹300 per cylinder targeted DBT subsidy.",
        "benefitOneLineHi": "गरीब परिवारों की महिलाओं को निःशुल्क गैस कनेक्शन, पहला भरा सिलेंडर, चूल्हा व ₹300 प्रति सिलेंडर सब्सिडी।",
        "benefits": [
            "Deposit-free LPG connection including security deposit of cylinder and pressure regulator",
            "Free first 14.2 kg LPG refill and hotplate (stove) at zero upfront cost",
            "₹300 direct cash subsidy per cylinder (up to 12 refills a year) credited via DBT"
        ],
        "eligibility": [
            "Adult woman belonging to poor/BPL household, SC/ST, PMAY beneficiary, or Antyodaya list",
            "No existing LPG connection in the same household"
        ],
        "documents": [
            "Aadhaar Card of the female applicant and adult family members",
            "Ration Card proving family composition (or self-declaration for migrant workers)",
            "Bank Account Passbook (Aadhaar linked)",
            "Active mobile number"
        ],
        "officialUrl": "https://pmuy.gov.in",
        "targetOccupations": ["homemaker", "agricultural_laborer", "artisan_craftsperson", "unemployed_jobseeker"],
        "maxIncomeInr": 250000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 4. Education & Scholarships
    {
        "id": "post-matric-sc",
        "slug": "post-matric-scholarship-sc-students",
        "name": "Post Matric Scholarship for SC Students",
        "nameHi": "अनुसूचित जाति (SC) छात्रों के लिए पोस्ट-मैट्रिक छात्रवृत्ति",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment",
        "benefitOneLine": "100% compulsory non-refundable fees covered plus monthly maintenance allowance up to ₹13,500/year.",
        "benefitOneLineHi": "पूर्ण कॉलेज/संस्थान फीस प्रतिपूर्ति एवं ₹13,500 प्रति वर्ष तक का निर्वाह भत्ता।",
        "benefits": [
            "Complete reimbursement of non-refundable tuition and institutional fees directly into student account",
            "Academic allowance ranging from ₹2,500 to ₹13,500 per annum depending on study course group",
            "Disbursed via Aadhaar-enabled DBT with automated verification through National Scholarship Portal"
        ],
        "eligibility": [
            "Students belonging to Scheduled Caste (SC) community studying in Class 11, 12, ITI, Diploma, Degree, or PG",
            "Total annual family income from all sources must not exceed ₹2,50,000"
        ],
        "documents": [
            "Valid SC Caste Certificate issued by competent revenue authority",
            "Annual Family Income Certificate",
            "Class 10 / Previous Qualifying Exam Marksheet",
            "College Fee Receipt & Bonafide Student Certificate",
            "Aadhaar Card and Bank Passbook (seeded with Aadhaar)"
        ],
        "officialUrl": "https://scholarships.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 250000,
        "minAge": 15,
        "maxAge": 35,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "post-matric-obc",
        "slug": "post-matric-scholarship-obc-students",
        "name": "Post Matric Scholarship for OBC Students (PM-YASASVI)",
        "nameHi": "अन्य पिछड़ा वर्ग (OBC) पोस्ट-मैट्रिक छात्रवृत्ति (पीएम-यशस्वी)",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment",
        "benefitOneLine": "Tuition fee reimbursement and academic allowance up to ₹10,000/year for OBC/EBC/DNT students.",
        "benefitOneLineHi": "ओबीसी/ईबीसी छात्रों हेतु कॉलेज फीस प्रतिपूर्ति एवं ₹10,000 वार्षिक तक शैक्षिक भत्ता।",
        "benefits": [
            "Tuition fee waiver according to government approved norms",
            "Maintenance allowance for hostellers and day scholars pursuing higher education",
            "DBT disbursement directly through National Scholarship Portal (NSP)"
        ],
        "eligibility": [
            "Students belonging to Other Backward Classes (OBC), EBC, or Nomadic/Semi-Nomadic tribes (DNT)",
            "Total parental annual income must not exceed ₹2,50,000"
        ],
        "documents": [
            "Valid OBC / Non-Creamy Layer Certificate",
            "Income Certificate issued by Tehsildar / competent authority",
            "Previous Year Marksheet with minimum passing marks",
            "College Admission Verification & Fee Receipt",
            "Aadhaar Card"
        ],
        "officialUrl": "https://scholarships.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 250000,
        "minAge": 15,
        "maxAge": 35,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "nmmss",
        "slug": "national-means-cum-merit-scholarship-scheme",
        "name": "NMMSS (National Means-cum-Merit Scholarship Scheme)",
        "nameHi": "राष्ट्रीय साधन सह-योग्यता छात्रवृत्ति योजना (एनएमएमएसएस)",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Education (Department of School Education & Literacy)",
        "benefitOneLine": "Scholarship of ₹12,000 per year (₹1,000/month) from Class 9 to Class 12 for meritorious poor students.",
        "benefitOneLineHi": "कक्षा 9वीं से 12वीं तक अध्ययन हेतु ₹12,000 प्रति वर्ष (₹1,000 प्रति माह) की छात्रवृत्ति।",
        "benefits": [
            "₹12,000 annual scholarship deposited directly into student's bank account",
            "Prevents school dropouts after Class 8 and supports completion of secondary education",
            "Selection based on state-level Mental Ability and Scholastic Aptitude Test (MAT/SAT)"
        ],
        "eligibility": [
            "Students studying in Class 8 in Government, Local body, or Government-aided schools with at least 55% marks in Class 7",
            "Parental annual income from all sources should not exceed ₹3,50,000"
        ],
        "documents": [
            "Class 7 Final Examination Marksheet",
            "Parental Income Certificate",
            "Aadhaar Card of student",
            "Caste / Disability Certificate (if applicable)"
        ],
        "officialUrl": "https://scholarships.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 350000,
        "minAge": 12,
        "maxAge": 18,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-yasasvi",
        "slug": "pm-yasasvi-top-class-school-education",
        "name": "PM-YASASVI (Top Class School Education Scholarship)",
        "nameHi": "पीएम-यशस्वी टॉप क्लास स्कूल शिक्षा छात्रवृत्ति",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment",
        "benefitOneLine": "Up to ₹75,000/year for Class 9-10 and ₹1,25,000/year for Class 11-12 in top empanelled schools.",
        "benefitOneLineHi": "उत्कृष्ट स्कूलों में कक्षा 9-10 हेतु ₹75,000 और 11-12 हेतु ₹1,25,000 प्रति वर्ष छात्रवृत्ति।",
        "benefits": [
            "Covers school tuition fees, hostel fees, and required books and stationery",
            "Enables OBC, EBC, and DNT students to study in premier residential and day boarding schools",
            "Entirely funded by Central Government via DBT"
        ],
        "eligibility": [
            "OBC, EBC, and DNT students studying in identified Top Class Schools in Class 9 or 11",
            "Annual family income must not exceed ₹2,50,000"
        ],
        "documents": [
            "Category Certificate (OBC/EBC/DNT)",
            "Income Certificate",
            "Aadhaar Card",
            "Admission letter from notified Top Class School"
        ],
        "officialUrl": "https://yet.nta.ac.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 250000,
        "minAge": 13,
        "maxAge": 19,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "central-sector-scholarship",
        "slug": "central-sector-scheme-of-scholarship-for-college-and-university",
        "name": "Central Sector Scholarship for College & University Students",
        "nameHi": "कॉलेज और विश्वविद्यालय के छात्रों के लिए केंद्रीय क्षेत्र छात्रवृत्ति",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Education (Department of Higher Education)",
        "benefitOneLine": "₹12,000/year for Graduation and ₹20,000/year for Post-Graduation for top 20th percentile students.",
        "benefitOneLineHi": "स्नातक हेतु ₹12,000/वर्ष तथा स्नातकोत्तर हेतु ₹20,000/वर्ष की मेधावी छात्रवृत्ति।",
        "benefits": [
            "₹12,000 per annum for the first 3 years of undergraduate degree",
            "₹20,000 per annum for post-graduate degree or 4th/5th year of professional courses",
            "Total 82,000 fresh scholarships awarded every year (50% reserved for girls)"
        ],
        "eligibility": [
            "Students above 80th percentile in relevant stream in Class 12 board examination",
            "Enrolled in regular full-time recognized degree course (not correspondence or distance)",
            "Family income less than ₹4,50,000 per annum"
        ],
        "documents": [
            "Class 12 Board Examination Marksheet & Roll Number",
            "Parental Annual Income Certificate",
            "College Admission Verification & Fee Receipt",
            "Aadhaar-linked Bank Account"
        ],
        "officialUrl": "https://scholarships.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 450000,
        "minAge": 17,
        "maxAge": 25,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "begum-hazrat-mahal",
        "slug": "begum-hazrat-mahal-national-scholarship",
        "name": "Begum Hazrat Mahal National Scholarship",
        "nameHi": "बेगम हज़रत महल राष्ट्रीय छात्रवृत्ति (अल्पसंख्यक बालिकाएं)",
        "category": "Education",
        "categoryHi": "शिक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Minority Affairs",
        "benefitOneLine": "₹5,000/year for Class 9-10 and ₹6,000/year for Class 11-12 for minority community girls.",
        "benefitOneLineHi": "कक्षा 9-10 हेतु ₹5,000 तथा 11-12 हेतु ₹6,000 वार्षिक सहायता अल्पसंख्यक छात्राओं के लिए।",
        "benefits": [
            "Financial aid for school fees, books, and educational supplies",
            "Encourages secondary and higher secondary schooling among underprivileged minority girls",
            "Direct transfer into girl student's Aadhaar-linked bank account"
        ],
        "eligibility": [
            "Girl students belonging to national minority communities (Muslim, Christian, Sikh, Buddhist, Jain, Parsi)",
            "Studying in Class 9 to 12 with at least 50% marks in previous class",
            "Annual family income not exceeding ₹2,00,000"
        ],
        "documents": [
            "Minority Community Certificate / Self Declaration",
            "Income Certificate issued by competent authority",
            "Previous Year Marksheet verified by School Principal",
            "Student's Aadhaar Card and Bank Passbook"
        ],
        "officialUrl": "https://scholarships.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 200000,
        "minAge": 13,
        "maxAge": 20,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 5. Entrepreneurship & Business Assistance
    {
        "id": "pm-mudra",
        "slug": "pradhan-mantri-mudra-yojana-pmmy",
        "name": "PM MUDRA Yojana (PMMY)",
        "nameHi": "प्रधानमंत्री मुद्रा योजना (पीएमएमवाई)",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DFS)",
        "benefitOneLine": "Collateral-free business loans up to ₹20,00,000 across Shishu, Kishore, Tarun, and Tarun Plus tiers.",
        "benefitOneLineHi": "बिना गारंटी के ₹20,00,000 तक का सस्ता व्यापार ऋण (शिशु, किशोर, तरुण व तरुण प्लस)।",
        "benefits": [
            "Shishu: Loans up to ₹50,000 for early-stage micro-ventures",
            "Kishore: Loans from ₹50,000 to ₹5,00,000 for business expansion",
            "Tarun: Loans from ₹5,00,000 to ₹10,00,000",
            "Tarun Plus: Extended loan limit up to ₹20,00,000 for previous successful borrowers",
            "Zero processing fee for Shishu and Kishore tiers and no collateral required"
        ],
        "eligibility": [
            "Non-farm micro and small enterprises, small manufacturers, shopkeepers, fruit/vegetable vendors, artisans",
            "Any Indian citizen having a feasible non-corporate business plan"
        ],
        "documents": [
            "Identity Proof (Aadhaar / Voter ID / PAN)",
            "Business Address Proof & Registration / Udyam Certificate",
            "Bank account statement for past 6 months",
            "Project report / Quotation of machinery or items to be purchased"
        ],
        "officialUrl": "https://mudra.org.in",
        "targetOccupations": ["artisan_craftsperson", "street_vendor_micro_entrepreneur", "gig_worker"],
        "maxIncomeInr": 2000000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-svanidhi",
        "slug": "pm-street-vendors-atmanirbhar-nidhi",
        "name": "PM SVANidhi (Street Vendor's AtmaNirbhar Nidhi)",
        "nameHi": "पीएम स्वनिधि (स्ट्रीट वेंडर्स आत्मनिर्भर निधि)",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Housing & Urban Affairs",
        "benefitOneLine": "Collateral-free working capital loan of ₹10,000, ₹20,000, and ₹50,000 with 7% interest subsidy.",
        "benefitOneLineHi": "रेहड़ी-पटरी वालों को ₹10,000, ₹20,000 व ₹50,000 का बिना गारंटी ऋण एवं 7% ब्याज सब्सिडी।",
        "benefits": [
            "First tranche: ₹10,000 loan repaid in 12 monthly installments",
            "Second tranche: ₹20,000 on timely repayment of first tranche; Third tranche: ₹50,000",
            "7% annual interest subsidy credited directly to bank account on timely payments",
            "Cashback up to ₹1,200 per year for conducting digital transactions (UPI/QR code)"
        ],
        "eligibility": [
            "Street vendors, hawkers, thelawalas vending in urban, peri-urban, and rural areas",
            "Possessing Certificate of Vending / ID card issued by Urban Local Body or Letter of Recommendation (LoR)"
        ],
        "documents": [
            "Aadhaar Card",
            "Vending Certificate or Vending ID / ULB Letter of Recommendation",
            "Aadhaar-linked Bank Account Passbook"
        ],
        "officialUrl": "https://pmsvanidhi.mohua.gov.in",
        "targetOccupations": ["street_vendor_micro_entrepreneur"],
        "maxIncomeInr": 400000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-vishwakarma",
        "slug": "pm-vishwakarma-yojana",
        "name": "PM Vishwakarma Yojana",
        "nameHi": "पीएम विश्वकर्मा योजना",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Micro, Small and Medium Enterprises",
        "benefitOneLine": "Free 5-day skill training with ₹500/day stipend, ₹15,000 toolkit grant, and 5% interest loans up to ₹3,00,000.",
        "benefitOneLineHi": "कारीगरों को ₹15,000 टूलकिट अनुदान, ₹500 दैनिक प्रशिक्षण भत्ता व 5% ब्याज पर ₹3 लाख का ऋण।",
        "benefits": [
            "Recognition through PM Vishwakarma Certificate and ID Card",
            "Basic skill training of 5-7 days with ₹500 per day stipend",
            "₹15,000 e-voucher / digital grant for purchase of modern toolkits",
            "Collateral-free credit support up to ₹1 Lakh (first tranche) and ₹2 Lakh (second tranche) at 5% interest rate"
        ],
        "eligibility": [
            "Traditional artisans working in 18 specified trades (carpenters, blacksmiths, goldsmiths, potters, sculptors, cobblers, tailors, etc.)",
            "Minimum age 18 years; only one member per family eligible"
        ],
        "documents": [
            "Aadhaar Card",
            "Active Mobile Number",
            "Bank Account Passbook Details",
            "Ration Card (for family composition verification)"
        ],
        "officialUrl": "https://pmvishwakarma.gov.in",
        "targetOccupations": ["artisan_craftsperson"],
        "maxIncomeInr": 500000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmegp",
        "slug": "prime-ministers-employment-generation-programme",
        "name": "PMEGP (Prime Minister's Employment Generation Programme)",
        "nameHi": "प्रधानमंत्री रोजगार सृजन कार्यक्रम (पीएमईजीपी)",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Micro, Small and Medium Enterprises / KVIC",
        "benefitOneLine": "Up to 35% government capital subsidy on project costs up to ₹50 Lakh for setting up new enterprises.",
        "benefitOneLineHi": "नया उद्योग स्थापित करने हेतु ₹50 लाख तक की परियोजना लागत पर 35% तक सरकारी सब्सिडी।",
        "benefits": [
            "Max project cost: ₹50 Lakh for manufacturing sector; ₹20 Lakh for service/business sector",
            "Capital subsidy: 15-25% for general category; 25-35% for SC, ST, OBC, Women, Ex-servicemen, Differently-abled",
            "Beneficiary contribution only 5-10% of total project cost"
        ],
        "eligibility": [
            "Any individual above 18 years of age with at least 8th standard pass for projects > ₹10 Lakh in manufacturing",
            "Only for establishing new micro enterprises (existing units not eligible)"
        ],
        "documents": [
            "Detailed Project Report (DPR)",
            "Aadhaar Card and PAN Card",
            "Educational Qualification Certificate (8th pass or above)",
            "Special Category Certificate (SC/ST/OBC/Disability/Ex-serviceman if applicable)",
            "EDP Training completion certificate"
        ],
        "officialUrl": "https://kviconline.gov.in",
        "targetOccupations": ["artisan_craftsperson", "unemployed_jobseeker", "street_vendor_micro_entrepreneur"],
        "maxIncomeInr": 1500000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "stand-up-india",
        "slug": "stand-up-india-scheme",
        "name": "Stand-Up India Scheme",
        "nameHi": "स्टैंड-अप इंडिया योजना",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DFS) / SIDBI",
        "benefitOneLine": "Bank loans between ₹10,00,000 and ₹1,00,00,000 for SC/ST and Women entrepreneurs for greenfield projects.",
        "benefitOneLineHi": "एससी/एसटी और महिला उद्यमियों हेतु ₹10 लाख से ₹1 करोड़ तक का ग्रीनफील्ड व्यापार ऋण।",
        "benefits": [
            "Composite loan (term loan + working capital) covering up to 85% of project cost",
            "Facilitates handholding support through SIDBI Standup Mitra portal",
            "Tenor up to 7 years with a moratorium period of up to 18 months"
        ],
        "eligibility": [
            "SC/ST and/or Woman entrepreneurs above 18 years of age",
            "For greenfield enterprises in manufacturing, services, agri-allied, or trading sectors",
            "In non-individual enterprises, 51% shareholding must be held by SC/ST and/or women"
        ],
        "documents": [
            "Aadhaar Card, Voter ID, and PAN Card",
            "SC/ST Caste Certificate (if applicable)",
            "Project Report with cost of plant & machinery",
            "Proof of business address and lease deed",
            "Bank statement for past 12 months"
        ],
        "officialUrl": "https://standupmitra.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2500000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "cgtmse",
        "slug": "credit-guarantee-fund-trust-for-micro-and-small-enterprises",
        "name": "CGTMSE (Credit Guarantee Scheme for Micro & Small Enterprises)",
        "nameHi": "सूक्ष्म और लघु उद्यमों के लिए क्रेडिट गारंटी योजना",
        "category": "Business",
        "categoryHi": "व्यवसाय एवं स्वरोजगार",
        "jurisdiction": "central",
        "ministry": "Ministry of Micro, Small and Medium Enterprises / SIDBI",
        "benefitOneLine": "Collateral-free credit guarantee coverage up to ₹5,00,00,000 for MSE loans without third-party guarantee.",
        "benefitOneLineHi": "बिना किसी तीसरे पक्ष की गारंटी के ₹5 करोड़ तक के एमएसई ऋण पर 85% तक सरकारी गारंटी।",
        "benefits": [
            "Guarantee coverage up to 85% for loans to women entrepreneurs, SC/ST, and ZED-certified units",
            "Guarantee coverage up to 75% for general category borrowers up to ₹5 Crore",
            "Enables genuine micro entrepreneurs without ancestral land/collateral to access formal bank credit"
        ],
        "eligibility": [
            "New and existing Micro and Small Enterprises engaged in manufacturing or service activities",
            "Must have a valid Udyam Registration Certificate"
        ],
        "documents": [
            "Udyam Registration Certificate",
            "PAN Card and Aadhaar Card",
            "Audited Financial Statements (for existing units) or Project Report (for new units)",
            "Bank application form for MSME loan"
        ],
        "officialUrl": "https://cgtmse.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 5000000,
        "minAge": 18,
        "maxAge": 70,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 6. Employment & Skill Development
    {
        "id": "mgnrega",
        "slug": "mahatma-gandhi-national-rural-employment-guarantee-act",
        "name": "MGNREGA",
        "nameHi": "महात्मा गांधी राष्ट्रीय ग्रामीण रोजगार गारंटी अधिनियम (मनरेगा)",
        "category": "Employment",
        "categoryHi": "रोजगार एवं कौशल",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development",
        "benefitOneLine": "Statutory guarantee of at least 100 days of wage employment per financial year for rural households.",
        "benefitOneLineHi": "प्रत्येक ग्रामीण परिवार को प्रति वित्तीय वर्ष कम से कम 100 दिनों के गारंटीकृत अकुशल रोजगार का अधिकार।",
        "benefits": [
            "Guaranteed 100 days of unskilled manual wage work per rural household per year",
            "Statutory minimum wages paid directly into bank/post office account within 15 days via DBT",
            "Unemployment allowance paid if work is not allocated within 15 days of application",
            "Creche facility and drinking water mandatory at work sites"
        ],
        "eligibility": [
            "Adult members of rural households willing to do unskilled manual work",
            "Must be resident of the Gram Panchayat area"
        ],
        "documents": [
            "MGNREGA Job Card (issued free by Gram Panchayat)",
            "Aadhaar Card (Aadhaar-based payment system enabled)",
            "Bank / Post Office Passbook"
        ],
        "officialUrl": "https://nrega.nic.in",
        "targetOccupations": ["agricultural_laborer", "unemployed_jobseeker", "farmer"],
        "maxIncomeInr": 200000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmkvy",
        "slug": "pradhan-mantri-kaushal-vikas-yojana-4-0",
        "name": "PMKVY 4.0 (Skill Development Scheme)",
        "nameHi": "प्रधानमंत्री कौशल विकास योजना 4.0 (पीएमकेवीवाई)",
        "category": "Employment",
        "categoryHi": "रोजगार एवं कौशल",
        "jurisdiction": "central",
        "ministry": "Ministry of Skill Development and Entrepreneurship",
        "benefitOneLine": "100% free industry-oriented skill training, NSQF certification, and placement assistance.",
        "benefitOneLineHi": "युवाओं हेतु पूर्णतः निःशुल्क उद्योग-उन्मुख कौशल प्रशिक्षण, राष्ट्रीय प्रमाणन व रोजगार सहायता।",
        "benefits": [
            "Free Short-Term Training (STT) and Recognition of Prior Learning (RPL) in modern trades",
            "Curriculum includes Industry 4.0 skills (AI, robotics, drone tech, 3D printing, green energy)",
            "National Skill Qualification Framework (NSQF) verified certificate and DigiLocker credential",
            "Direct placement facilitation through Rozgar Melas"
        ],
        "eligibility": [
            "Unemployed youth, school/college dropouts possessing an Aadhaar card",
            "Age between 15 and 45 years"
        ],
        "documents": [
            "Aadhaar Card",
            "Bank Account Passbook",
            "Educational Qualification Certificate (Class 5, 8, 10, or 12 as per course requirement)"
        ],
        "officialUrl": "https://pmkvyofficial.org",
        "targetOccupations": ["student", "unemployed_jobseeker", "gig_worker"],
        "maxIncomeInr": 800000,
        "minAge": 15,
        "maxAge": 45,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "naps",
        "slug": "national-apprenticeship-promotion-scheme",
        "name": "NAPS (National Apprenticeship Promotion Scheme)",
        "nameHi": "राष्ट्रीय शिक्षुता संवर्धन योजना (एनएपीएस)",
        "category": "Employment",
        "categoryHi": "रोजगार एवं कौशल",
        "jurisdiction": "central",
        "ministry": "Ministry of Skill Development and Entrepreneurship",
        "benefitOneLine": "Direct stipend support of ₹1,500/month by Government alongside employer stipend for apprentices.",
        "benefitOneLineHi": "शिक्षुओं को व्यावहारिक औद्योगिक प्रशिक्षण के दौरान प्रतिमाह ₹1,500 की सीधी सरकारी सहायता।",
        "benefits": [
            "Government contributes 25% of prescribed stipend up to ₹1,500 per month directly via DBT",
            "Hands-on shop floor training in leading private and public sector companies",
            "National Apprenticeship Certificate (NAC) recognized across industries"
        ],
        "eligibility": [
            "Indian citizens above 14 years of age (18 for hazardous occupations) possessing minimum educational qualification (Class 5 to ITI/Diploma/Graduate)"
        ],
        "documents": [
            "Aadhaar Card",
            "Educational Qualification Certificate / ITI Marksheet",
            "Bank Account Details for DBT transfer"
        ],
        "officialUrl": "https://apprenticeshipindia.gov.in",
        "targetOccupations": ["student", "unemployed_jobseeker"],
        "maxIncomeInr": 800000,
        "minAge": 14,
        "maxAge": 35,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "ddu-gky",
        "slug": "deen-dayal-upadhyaya-grameen-kaushalya-yojana",
        "name": "DDU-GKY (Deen Dayal Upadhyaya Grameen Kaushalya Yojana)",
        "nameHi": "दीन दयाल उपाध्याय ग्रामीण कौशल्या योजना",
        "category": "Employment",
        "categoryHi": "रोजगार एवं कौशल",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development",
        "benefitOneLine": "Free residential skill training with guaranteed minimum 70% job placement for rural poor youth.",
        "benefitOneLineHi": "ग्रामीण निर्धन युवाओं के लिए निःशुल्क आवासीय कौशल प्रशिक्षण और न्यूनतम 70% गारंटीशुदा रोजगार।",
        "benefits": [
            "Free boarding, lodging, uniform, books, and tablet for digital training",
            "Mandatory post-placement support of ₹1,000 to ₹3,000 per month for initial 2-6 months",
            "Guaranteed minimum 70% placement with regular monthly salary"
        ],
        "eligibility": [
            "Rural youth aged 15-35 years (up to 45 years for SC/ST/Women/PWD)",
            "Belonging to BPL, Antyodaya, or MGNREGA household with 15+ days work"
        ],
        "documents": [
            "Aadhaar Card",
            "BPL Ration Card or MGNREGA Job Card",
            "School Leaving Certificate (minimum Class 8 or 10 pass)"
        ],
        "officialUrl": "https://ddugky.gov.in",
        "targetOccupations": ["unemployed_jobseeker"],
        "maxIncomeInr": 200000,
        "minAge": 15,
        "maxAge": 45,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmrpy",
        "slug": "pradhan-mantri-rozgar-protsahan-yojana",
        "name": "PMRPY (Formal Employment Incentive Scheme)",
        "nameHi": "प्रधानमंत्री रोजगार प्रोत्साहन योजना",
        "category": "Employment",
        "categoryHi": "रोजगार एवं कौशल",
        "jurisdiction": "central",
        "ministry": "Ministry of Labour and Employment / EPFO",
        "benefitOneLine": "Government pays the full 12% employer's EPF/EPS contribution for new formal sector workers.",
        "benefitOneLineHi": "नए औपचारिक कर्मचारियों हेतु 12% नियोक्ता ईपीएफ अंशदान का सरकार द्वारा वहन।",
        "benefits": [
            "100% government contribution of employer's 12% share (8.33% EPS + 3.67% EPF) for 3 years",
            "Encourages formalization of informal workers with social security safety net",
            "Employees receive Universal Account Number (UAN) and retirement/pension coverage"
        ],
        "eligibility": [
            "New employees registered with EPFO earning up to ₹15,000 per month",
            "Possessing valid Aadhaar-seeded Universal Account Number (UAN)"
        ],
        "documents": [
            "Aadhaar Card linked to Mobile Number",
            "EPFO UAN Details",
            "Bank Account Passbook"
        ],
        "officialUrl": "https://pmrpy.gov.in",
        "targetOccupations": ["salaried_employee", "unemployed_jobseeker"],
        "maxIncomeInr": 180000,
        "minAge": 18,
        "maxAge": 58,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 7. Women & Child Welfare
    {
        "id": "sukanya-samriddhi",
        "slug": "sukanya-samriddhi-yojana-ssy",
        "name": "Sukanya Samriddhi Yojana (SSY)",
        "nameHi": "सुकन्या समृद्धि योजना (एसएसवाई)",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DEA) / India Post",
        "benefitOneLine": "Highest government small-savings interest rate (8.2%) with complete tax exemption under EEE.",
        "benefitOneLineHi": "बेटियों के भविष्य हेतु सर्वाधिक 8.2% ब्याज दर और आयकर में पूर्ण छूट (EEE दर्जा)।",
        "benefits": [
            "Guaranteed high interest rate (currently 8.2% compounded annually)",
            "Triple tax benefit: 80C deduction, tax-free interest, and tax-free maturity",
            "Deposit between ₹250 and ₹1,50,000 per financial year for 15 years",
            "Partial withdrawal up to 50% allowed after age 18 for girl's higher education"
        ],
        "eligibility": [
            "Girl child citizen of India up to 10 years of age at the time of account opening",
            "Account opened by parent or legal guardian; maximum 2 accounts per family (3 for twins)"
        ],
        "documents": [
            "Birth Certificate of the girl child",
            "Identity and Address proof of parent/guardian (Aadhaar / Voter ID)",
            "Passport size photograph of child and parent"
        ],
        "officialUrl": "https://nsiindia.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2500000,
        "minAge": 0,
        "maxAge": 10,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmmvy",
        "slug": "pradhan-mantri-matru-vandana-yojana",
        "name": "PMMVY (Pradhan Mantri Matru Vandana Yojana)",
        "nameHi": "प्रधानमंत्री मातृ वंदना योजना (पीएमएमवीवाई)",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Women and Child Development",
        "benefitOneLine": "Cash maternity benefit of ₹5,000 for first child and ₹6,000 for second child (if girl) via DBT.",
        "benefitOneLineHi": "पहले बच्चे पर ₹5,000 और दूसरी संतान बालिका होने पर ₹6,000 की सीधी मातृ वंदना सहायता।",
        "benefits": [
            "₹5,000 in two installments for first living child on ANC registration and institutional birth",
            "₹6,000 in single installment on birth of second child if the child is a girl",
            "Compensates for wage loss during pregnancy and promotes adequate nutrition and rest"
        ],
        "eligibility": [
            "Pregnant women and lactating mothers who are not in regular government employment",
            "Family income under ₹8 Lakh, or possessing BPL/Ration card, or MGNREGA/PM-KISAN beneficiary"
        ],
        "documents": [
            "Mother and Child Protection (MCP) Card with recorded ANC checkups",
            "Aadhaar Card of pregnant mother and husband",
            "Aadhaar-seeded Bank Account Passbook",
            "Child's Birth Certificate (for second installment)"
        ],
        "officialUrl": "https://pmmvy.wcd.gov.in",
        "targetOccupations": ["homemaker", "agricultural_laborer", "all"],
        "maxIncomeInr": 800000,
        "minAge": 19,
        "maxAge": 45,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "bbbp",
        "slug": "beti-bachao-beti-padhao-scheme",
        "name": "Beti Bachao Beti Padhao (BBBP)",
        "nameHi": "बेटी बचाओ बेटी पढ़ाओ योजना",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Women and Child Development",
        "benefitOneLine": "Comprehensive intervention to prevent female foeticide and ensure 100% girls' secondary education.",
        "benefitOneLineHi": "कन्या भ्रूण हत्या रोकथाम, बाल लिंगानुपात में सुधार और बालिकाओं की 100% माध्यमिक शिक्षा।",
        "benefits": [
            "Zero fees and free textbooks, uniforms, and bicycle distribution for girl students in government schools",
            "Free sanitary pad vending machines in rural higher secondary schools",
            "District-level institutional support and police oversight for protection of girl children"
        ],
        "eligibility": [
            "All Indian families with girl children; implemented across all 700+ districts of India"
        ],
        "documents": [
            "Girl Child's Birth Certificate",
            "Parent's Aadhaar Card",
            "School Enrollment Records"
        ],
        "officialUrl": "https://wcd.nic.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2500000,
        "minAge": 0,
        "maxAge": 18,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "poshan-abhiyaan",
        "slug": "poshan-abhiyaan-national-nutrition-mission",
        "name": "POSHAN Abhiyaan (National Nutrition Mission)",
        "nameHi": "पोषण अभियान (राष्ट्रीय पोषण मिशन)",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Women and Child Development",
        "benefitOneLine": "Free hot cooked meals and fortified take-home rations for children under 6 and mothers.",
        "benefitOneLineHi": "6 वर्ष तक के बच्चों और गर्भवती/धात्री माताओं को पौष्टिक गर्म भोजन और फोर्टिफाइड राशन।",
        "benefits": [
            "Free daily supplemental nutrition through 14 Lakh Anganwadi centers",
            "Take-Home Ration (THR) packets fortified with micronutrients, iron, and folic acid",
            "Growth monitoring and early identification of Severe Acute Malnutrition (SAM)"
        ],
        "eligibility": [
            "Children aged 6 months to 6 years",
            "Pregnant women and lactating mothers"
        ],
        "documents": [
            "Anganwadi Registration Number",
            "Child's / Mother's Aadhaar Card"
        ],
        "officialUrl": "https://poshanabhiyaan.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2000000,
        "minAge": 0,
        "maxAge": 45,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "mssc",
        "slug": "mahila-samman-savings-certificate",
        "name": "Mahila Samman Savings Certificate (MSSC)",
        "nameHi": "महिला सम्मान बचत प्रमाण पत्र (एमएसएससी)",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DEA) / India Post",
        "benefitOneLine": "Fixed 7.5% annual return for women for a 2-year tenure with flexible partial withdrawal up to 40%.",
        "benefitOneLineHi": "महिलाओं हेतु 7.5% की सुनिश्चित वार्षिक ब्याज दर पर 2 वर्षीय सुरक्षित सरकारी बचत योजना।",
        "benefits": [
            "Guaranteed 7.5% per annum interest rate compounded quarterly",
            "Tenor of 2 years with deposit limits from ₹1,000 to ₹2,00,000",
            "40% partial withdrawal permitted after 1 year of account opening"
        ],
        "eligibility": [
            "Any woman or a guardian on behalf of a minor girl child"
        ],
        "documents": [
            "Aadhaar Card and PAN Card",
            "MSSC Application Form (at Post Office or authorized bank)",
            "KYC documentation"
        ],
        "officialUrl": "https://indiapost.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2500000,
        "minAge": 1,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "mission-vatsalya",
        "slug": "mission-vatsalya-child-protection-services",
        "name": "Mission Vatsalya (Child Protection Services)",
        "nameHi": "मिशन वात्सल्य (बाल संरक्षण सेवाएं)",
        "category": "Women & Child",
        "categoryHi": "महिला एवं बाल विकास",
        "jurisdiction": "central",
        "ministry": "Ministry of Women and Child Development",
        "benefitOneLine": "Non-institutional care sponsorship of ₹4,000 per month for vulnerable, orphan, and foster children.",
        "benefitOneLineHi": "अनाथ, असहाय और देखरेख की आवश्यकता वाले बच्चों हेतु ₹4,000 प्रति माह प्रायोजन सहायता।",
        "benefits": [
            "₹4,000 per child per month sponsorship support to families in extreme distress",
            "Free shelter, medical care, education, and vocational training in Child Care Institutions",
            "Rehabilitation support through Child Welfare Committees (CWC)"
        ],
        "eligibility": [
            "Children in need of care and protection: orphans, abandoned children, children of single/widow parents",
            "Rural family annual income below ₹72,000; Urban family income below ₹96,000"
        ],
        "documents": [
            "Child's Birth Certificate or age assessment by CWC",
            "Death Certificate of parent(s) where applicable",
            "Income Certificate of guardian / family",
            "Aadhaar Card of guardian"
        ],
        "officialUrl": "https://wcd.nic.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 100000,
        "minAge": 0,
        "maxAge": 18,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 8. Pensions & Social Assistance
    {
        "id": "atal-pension",
        "slug": "atal-pension-yojana-apy",
        "name": "Atal Pension Yojana (APY)",
        "nameHi": "अटल पेंशन योजना (एपीवाई)",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DFS) / PFRDA",
        "benefitOneLine": "Guaranteed lifetime monthly pension of ₹1,000 to ₹5,000 after age 60 for unorganized workers.",
        "benefitOneLineHi": "असंगठित क्षेत्र के कामगारों हेतु 60 वर्ष की आयु के बाद ₹1,000 से ₹5,000 तक की आजीवन मासिक पेंशन।",
        "benefits": [
            "Guaranteed minimum monthly pension of ₹1,000, ₹2,000, ₹3,000, ₹4,000, or ₹5,000",
            "Pension continues to spouse after subscriber's death; accumulated corpus returned to nominee",
            "Low monthly contribution starting as low as ₹42 per month (for 18-year-olds)"
        ],
        "eligibility": [
            "Indian citizens aged between 18 and 40 years having a savings bank account",
            "Must not be an income-tax payer (as per updated rules from Oct 2022)"
        ],
        "documents": [
            "Savings Bank Account Passbook with auto-debit consent",
            "Aadhaar Card",
            "Active mobile number"
        ],
        "officialUrl": "https://npscra.nsdl.co.in",
        "targetOccupations": ["agricultural_laborer", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "gig_worker", "unemployed_jobseeker"],
        "maxIncomeInr": 400000,
        "minAge": 18,
        "maxAge": 40,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-sym",
        "slug": "pradhan-mantri-shram-yogi-maan-dhan",
        "name": "PM-SYM (Shram Yogi Maan-dhan Yojana)",
        "nameHi": "प्रधानमंत्री श्रम योगी मान-धन योजना (पीएम-एसवाईएम)",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Labour and Employment",
        "benefitOneLine": "Guaranteed ₹3,000 monthly pension after age 60 with 50% matching government co-contribution.",
        "benefitOneLineHi": "60 वर्ष के बाद ₹3,000 मासिक सुनिश्चित पेंशन, 50% अंशदान केंद्र सरकार द्वारा वहन।",
        "benefits": [
            "Assured monthly pension of ₹3,000 credited via DBT to bank account",
            "50:50 matching contribution: user contributes ₹55 to ₹200/month, government matches equal amount",
            "Family pension of 50% (₹1,500/month) to spouse upon subscriber's demise"
        ],
        "eligibility": [
            "Unorganized workers (drivers, rickshaw pullers, domestic workers, ragpickers, construction laborers)",
            "Monthly income up to ₹15,000; Age between 18 and 40 years",
            "Must not be covered under EPFO/ESIC/NPS or paying income tax"
        ],
        "documents": [
            "Aadhaar Card",
            "Savings Bank Account Passbook / Jan Dhan Account details",
            "e-Shram card (if registered)"
        ],
        "officialUrl": "https://maandhan.in",
        "targetOccupations": ["agricultural_laborer", "artisan_craftsperson", "street_vendor_micro_entrepreneur", "gig_worker"],
        "maxIncomeInr": 180000,
        "minAge": 18,
        "maxAge": 40,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-kmy",
        "slug": "pradhan-mantri-kisan-maan-dhan-yojana",
        "name": "PM-KMY (Kisan Maan-dhan Yojana)",
        "nameHi": "प्रधानमंत्री किसान मान-धन योजना (पीएम-केएमवाई)",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Agriculture & Farmers Welfare / LIC",
        "benefitOneLine": "Assured minimum pension of ₹3,000 per month for small and marginal farmers on attaining 60 years.",
        "benefitOneLineHi": "छोटे और सीमांत किसानों हेतु 60 वर्ष की आयु के बाद ₹3,000 प्रतिमाह की सुनिश्चित पेंशन।",
        "benefits": [
            "₹3,000 monthly pension guaranteed by Government of India through Life Insurance Corporation (LIC)",
            "Equal 50% contribution paid by Central Government into farmer's pension account",
            "Option to pay monthly contribution directly from PM-KISAN installment"
        ],
        "eligibility": [
            "Small and marginal farmers owning cultivable land up to 2 hectares (5 acres)",
            "Age between 18 and 40 years at entry"
        ],
        "documents": [
            "Aadhaar Card",
            "Land Record (Khasra / Khatauni showing cultivable land <= 2 hectares)",
            "Bank Account Passbook"
        ],
        "officialUrl": "https://pmkmy.gov.in",
        "targetOccupations": ["farmer", "smallholder_farmer"],
        "maxIncomeInr": 300000,
        "minAge": 18,
        "maxAge": 40,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "ignoaps",
        "slug": "indira-gandhi-national-old-age-pension-scheme",
        "name": "IGNOAPS (National Old Age Pension Scheme)",
        "nameHi": "इंदिरा गांधी राष्ट्रीय वृद्धावस्था पेंशन योजना",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development (NSAP)",
        "benefitOneLine": "Monthly non-contributory welfare pension for destitute senior citizens living below poverty line.",
        "benefitOneLineHi": "गरीबी रेखा से नीचे जीवनयापन करने वाले बुजुर्गों हेतु सीधी मासिक वृद्धावस्था पेंशन सहायता।",
        "benefits": [
            "Monthly cash grant (Central component + State top-up totaling ₹500 to ₹2,500/month depending on state)",
            "Higher rate applicable for super senior citizens aged 80 years and above",
            "Completely non-contributory; paid monthly via DBT into bank or post office account"
        ],
        "eligibility": [
            "Indian citizens aged 60 years and above",
            "Household must be classified Below Poverty Line (BPL) as per official state/SECC norms"
        ],
        "documents": [
            "Age Proof (Aadhaar Card / Voter ID / Birth Certificate)",
            "BPL Ration Card or BPL Certificate issued by Gram Panchayat / Municipality",
            "Bank / Post Office Passbook"
        ],
        "officialUrl": "https://nsap.nic.in",
        "targetOccupations": ["retired_senior", "unemployed_jobseeker"],
        "maxIncomeInr": 100000,
        "minAge": 60,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "ignwps",
        "slug": "indira-gandhi-national-widow-pension-scheme",
        "name": "IGNWPS (National Widow Pension Scheme)",
        "nameHi": "इंदिरा गांधी राष्ट्रीय विधवा पेंशन योजना",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development (NSAP)",
        "benefitOneLine": "Monthly livelihood pension for impoverished widows aged 40 to 79 years living below poverty line.",
        "benefitOneLineHi": "गरीबी रेखा से नीचे की विधवा महिलाओं हेतु ₹500 से ₹2,500 प्रतिमाह की सामाजिक सुरक्षा पेंशन।",
        "benefits": [
            "Direct monthly financial support deposited via DBT into the widow's bank account",
            "State top-up additions ensure dignified monthly subsistence",
            "Automatically transitions to Old Age Pension scheme at age 80 with enhanced rate"
        ],
        "eligibility": [
            "Widows aged between 40 and 79 years",
            "Belonging to a household living Below Poverty Line (BPL)"
        ],
        "documents": [
            "Husband's Death Certificate",
            "Aadhaar Card of applicant",
            "BPL Ration Card or Income Certificate",
            "Bank Account Passbook"
        ],
        "officialUrl": "https://nsap.nic.in",
        "targetOccupations": ["homemaker", "unemployed_jobseeker"],
        "maxIncomeInr": 100000,
        "minAge": 40,
        "maxAge": 79,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pmsby",
        "slug": "pradhan-mantri-suraksha-bima-yojana",
        "name": "PMSBY (Accident Insurance Scheme)",
        "nameHi": "प्रधानमंत्री सुरक्षा बीमा योजना (पीएमएसबीवाई)",
        "category": "Pensions",
        "categoryHi": "पेंशन एवं सामाजिक सुरक्षा",
        "jurisdiction": "central",
        "ministry": "Ministry of Finance (DFS)",
        "benefitOneLine": "₹2,00,000 accidental death/full disability cover at an ultra-low premium of just ₹20 per year.",
        "benefitOneLineHi": "मात्र ₹20 प्रति वर्ष के प्रीमियम पर ₹2,00,000 का आकस्मिक मृत्यु एवं पूर्ण दिव्यांगता बीमा।",
        "benefits": [
            "₹2,00,000 compensation for accidental death or permanent total disability",
            "₹1,00,000 compensation for permanent partial disability (loss of one eye/limb)",
            "Automatic annual debit of ₹20 from savings bank account each May"
        ],
        "eligibility": [
            "All Indian citizens aged 18 to 70 years holding a savings bank account"
        ],
        "documents": [
            "Savings Bank Account with Aadhaar linkage and auto-debit consent",
            "Nominee details"
        ],
        "officialUrl": "https://financialservices.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2000000,
        "minAge": 18,
        "maxAge": 70,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 9. Disability Support
    {
        "id": "igndps",
        "slug": "indira-gandhi-national-disability-pension-scheme",
        "name": "IGNDPS (National Disability Pension Scheme)",
        "nameHi": "इंदिरा गांधी राष्ट्रीय दिव्यांग पेंशन योजना",
        "category": "Disability",
        "categoryHi": "दिव्यांगजन सशक्तिकरण",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development (NSAP)",
        "benefitOneLine": "Monthly disability pension for severely disabled individuals (80%+ disability) from BPL families.",
        "benefitOneLineHi": "80% या अधिक दिव्यांगता वाले बीपीएल व्यक्तियों हेतु मासिक दिव्यांगता पेंशन सहायता।",
        "benefits": [
            "Monthly financial pension deposited via DBT into beneficiary's bank account",
            "Supplementary disability allowance and medical care subsidies by State Governments",
            "Automatic lifetime coverage as long as disability and poverty criteria are maintained"
        ],
        "eligibility": [
            "Persons with severe or multiple disabilities with 80% or more disability degree",
            "Age between 18 and 79 years; belonging to Below Poverty Line (BPL) family"
        ],
        "documents": [
            "Unique Disability ID (UDID) Card or Disability Medical Certificate (80%+ degree)",
            "BPL Ration Card or BPL Certificate",
            "Aadhaar Card",
            "Bank Account Passbook"
        ],
        "officialUrl": "https://nsap.nic.in",
        "targetOccupations": ["unemployed_jobseeker", "all"],
        "maxIncomeInr": 100000,
        "minAge": 18,
        "maxAge": 79,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "adip",
        "slug": "adip-scheme-assistance-to-disabled-persons",
        "name": "ADIP Scheme (Free Aids & Assistive Devices)",
        "nameHi": "एडिप योजना (दिव्यांगजनों को सहायक उपकरण वितरण)",
        "category": "Disability",
        "categoryHi": "दिव्यांगजन सशक्तिकरण",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment (DEPwD)",
        "benefitOneLine": "100% free motorized tricycles, wheelchairs, smart canes, digital hearing aids, and artificial limbs.",
        "benefitOneLineHi": "दिव्यांगजनों को मोटराइज्ड ट्राइसाइकिल, व्हीलचेयर, कान की मशीन व कृत्रिम अंग पूर्णतः निःशुल्क।",
        "benefits": [
            "Completely free aids and appliances up to ₹15,000 unit cost for monthly income < ₹22,500",
            "50% subsidy for income between ₹22,500 and ₹30,000 per month",
            "High-end devices included: Motorized tricycles, cochlear implants (up to ₹6 Lakh for children), DAISY players, smart sticks for the blind"
        ],
        "eligibility": [
            "Indian citizens of any age with certified disability of 40% or more",
            "Monthly income from all sources not exceeding ₹30,000",
            "Must not have received similar assistance in last 3 years (1 year for children)"
        ],
        "documents": [
            "UDID Card or Disability Certificate (40%+)",
            "Income Certificate or BPL Ration Card",
            "Aadhaar Card",
            "Two passport size photographs showing visible disability"
        ],
        "officialUrl": "https://disabilityaffairs.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 360000,
        "minAge": 1,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "udid-card",
        "slug": "unique-disability-id-card-scheme",
        "name": "UDID (Unique Disability Identity Card Scheme)",
        "nameHi": "विशिष्ट दिव्यांगता पहचान पत्र (स्वावलंबन कार्ड / यूडीआईडी)",
        "category": "Disability",
        "categoryHi": "दिव्यांगजन सशक्तिकरण",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment (DEPwD)",
        "benefitOneLine": "Single national pan-India disability card granting travel concessions, quota, and welfare benefits.",
        "benefitOneLineHi": "एकल राष्ट्रीय दिव्यांग पहचान पत्र जो देश भर में रेल, बस छूट व सरकारी लाभ प्रदान करता है।",
        "benefits": [
            "Nationwide validity across all states and central ministries without needing separate state certificates",
            "Concessional travel in Indian Railways (up to 75% discount) and state transport buses",
            "DigiLocker integrated QR-code verifiable smart card for all 21 disabilities under RPwD Act 2016"
        ],
        "eligibility": [
            "Any Indian citizen having a permanent or temporary benchmark disability of 40% or more across the 21 notified disabilities"
        ],
        "documents": [
            "Aadhaar Card or Photo ID",
            "Medical Assessment Report from Chief Medical Officer (CMO) / District Medical Board",
            "Address Proof",
            "Recent passport photograph"
        ],
        "officialUrl": "https://swavlambancard.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 2000000,
        "minAge": 0,
        "maxAge": 100,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "ddrs",
        "slug": "deendayal-disabled-rehabilitation-scheme",
        "name": "DDRS (Deendayal Disabled Rehabilitation Scheme)",
        "nameHi": "दीनदयाल दिव्यांग पुनर्वास योजना (डीडीआरएस)",
        "category": "Disability",
        "categoryHi": "दिव्यांगजन सशक्तिकरण",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment (DEPwD)",
        "benefitOneLine": "Free special school education, vocational rehabilitation, and speech/physiotherapy therapy services.",
        "benefitOneLineHi": "दिव्यांग बच्चों हेतु विशेष स्कूल, व्यावसायिक पुनर्वास और फिजियोथेरेपी/स्पीच थेरेपी की निःशुल्क सेवाएं।",
        "benefits": [
            "Free schooling in specialized institutions for visual, hearing, intellectual, and locomotor disabilities",
            "Vocational skill training and early intervention centers for children with developmental delays",
            "Free hostel and transportation facilities for special needs students"
        ],
        "eligibility": [
            "Persons with benchmark disabilities as defined under Rights of Persons with Disabilities Act 2016"
        ],
        "documents": [
            "Disability Certificate or UDID Card",
            "Aadhaar Card",
            "Income Certificate of parents/guardian"
        ],
        "officialUrl": "https://disabilityaffairs.gov.in",
        "targetOccupations": ["student", "all"],
        "maxIncomeInr": 600000,
        "minAge": 3,
        "maxAge": 35,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "nfpwd",
        "slug": "national-fellowship-for-persons-with-disabilities",
        "name": "NFPwD (National Fellowship for Persons with Disabilities)",
        "nameHi": "दिव्यांगजनों के लिए राष्ट्रीय फैलोशिप (एनएफपीडब्ल्यूडी)",
        "category": "Disability",
        "categoryHi": "दिव्यांगजन सशक्तिकरण",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment (DEPwD) / UGC",
        "benefitOneLine": "₹37,000/month (JRF) to ₹42,000/month (SRF) fellowship for disabled scholars pursuing M.Phil / Ph.D.",
        "benefitOneLineHi": "उच्च शोध (एम.फिल/पीएच.डी.) हेतु दिव्यांग शोधार्थियों को ₹37,000 से ₹42,000 प्रतिमाह की फैलोशिप।",
        "benefits": [
            "Monthly stipend of ₹37,000 for initial 2 years (JRF) and ₹42,000 for remaining years (SRF)",
            "Contingency grant up to ₹25,000 per annum for humanities and science research",
            "Escorts/Reader assistance of ₹3,000 per month for visually impaired or physically disabled scholars"
        ],
        "eligibility": [
            "Candidates with benchmark disability (40% or more) admitted into full-time M.Phil/Ph.D. in recognized universities",
            "Must have qualified UGC-NET or CSIR-NET"
        ],
        "documents": [
            "UDID Card / Disability Certificate",
            "Post-Graduation Degree Marksheet with at least 50% marks",
            "University Research Admission Letter / Guide Consent",
            "UGC-NET / CSIR-NET Score Card"
        ],
        "officialUrl": "https://disabilityaffairs.gov.in",
        "targetOccupations": ["student"],
        "maxIncomeInr": 1000000,
        "minAge": 21,
        "maxAge": 40,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },

    # 10. Social Justice & Vulnerable Groups
    {
        "id": "pm-janman",
        "slug": "pm-janjati-adivasi-nyaya-maha-abhiyan",
        "name": "PM-JANMAN (Tribal Welfare Maha Abhiyan)",
        "nameHi": "पीएम-जनमन (प्रधानमंत्री जनजाति आदिवासी न्याय महा अभियान)",
        "category": "Social Justice",
        "categoryHi": "सामाजिक न्याय एवं अधिकारिता",
        "jurisdiction": "central",
        "ministry": "Ministry of Tribal Affairs",
        "benefitOneLine": "100% saturation of pucca housing, electricity, water, roads, and mobile connectivity for PVTGs.",
        "benefitOneLineHi": "विशेष रूप से कमजोर जनजातीय समूहों (PVTGs) हेतु पक्के मकान, बिजली, सड़क व सुरक्षित आजीविका।",
        "benefits": [
            "₹2,39,000 unit assistance for constructing pucca house under PMAY-G PVTG component",
            "Off-grid solar electricity connection for remote tribal habitations",
            "Multipurpose community centers, mobile medical units, and dedicated Van Dhan Vikas Kendras"
        ],
        "eligibility": [
            "Families belonging to 75 Particularly Vulnerable Tribal Groups (PVTGs) residing in 18 States and UTs"
        ],
        "documents": [
            "ST Tribe Certificate stating PVTG affiliation",
            "Aadhaar Card",
            "Habitation verification by Tribal Welfare Inspector"
        ],
        "officialUrl": "https://tribal.nic.in",
        "targetOccupations": ["farmer", "agricultural_laborer", "artisan_craftsperson", "all"],
        "maxIncomeInr": 200000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-gkay",
        "slug": "pradhan-mantri-garib-kalyan-anna-yojana",
        "name": "PMGKAY (Free Foodgrain Welfare Scheme)",
        "nameHi": "प्रधानमंत्री गरीब कल्याण अन्न योजना (पीएमजीकेएवाई)",
        "category": "Social Justice",
        "categoryHi": "सामाजिक न्याय एवं अधिकारिता",
        "jurisdiction": "central",
        "ministry": "Ministry of Consumer Affairs, Food & Public Distribution",
        "benefitOneLine": "5 kg free foodgrains (wheat/rice) per person per month to over 81 Crore vulnerable citizens.",
        "benefitOneLineHi": "81 करोड़ से अधिक नागरिकों को प्रतिमाह 5 किलो मुफ्त खाद्यान्न (गेहूं/चावल) वितरण।",
        "benefits": [
            "Completely free 5 kg foodgrains (rice or wheat) per individual per month under Priority Household (PHH)",
            "35 kg free foodgrains per family per month for Antyodaya Anna Yojana (AAY) families",
            "Portability enabled nationwide through One Nation One Ration Card (ONORC)"
        ],
        "eligibility": [
            "Priority Household (PHH) and Antyodaya Anna Yojana (AAY) ration cardholders under National Food Security Act (NFSA)"
        ],
        "documents": [
            "Active NFSA Ration Card",
            "Aadhaar Card (for biometric e-POS ration collection)"
        ],
        "officialUrl": "https://dfpd.gov.in",
        "targetOccupations": ["agricultural_laborer", "farmer", "street_vendor_micro_entrepreneur", "artisan_craftsperson", "unemployed_jobseeker"],
        "maxIncomeInr": 250000,
        "minAge": 0,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "smile-scheme",
        "slug": "smile-support-for-marginalized-individuals-for-livelihood-and-enterprise",
        "name": "SMILE Scheme (Transgender & Beggary Rehabilitation)",
        "nameHi": "स्माइल योजना (ट्रांसजेंडर एवं भिक्षावृत्ति पुनर्वास)",
        "category": "Social Justice",
        "categoryHi": "सामाजिक न्याय एवं अधिकारिता",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment",
        "benefitOneLine": "Free skill development training, PM-JAY TG health insurance card, and Garima Greh shelter homes.",
        "benefitOneLineHi": "ट्रांसजेंडर व्यक्तियों हेतु निःशुल्क कौशल प्रशिक्षण, ₹5 लाख का स्वास्थ्य कार्ड व गरिमा गृह आश्रय।",
        "benefits": [
            "Special PM-JAY package providing up to ₹5,00,000 health cover including gender-affirming surgery",
            "Monthly stipend during skill training under PM-DAKSH",
            "Safe shelter, food, and psycho-social counseling at Garima Greh homes"
        ],
        "eligibility": [
            "Transgender individuals possessing Transgender Certificate/ID card from National Portal",
            "Persons engaged in the act of begging identified by municipal surveys"
        ],
        "documents": [
            "Transgender ID Card issued via national portal or Magistrate Certificate",
            "Aadhaar Card",
            "Bank Account Details"
        ],
        "officialUrl": "https://socialjustice.gov.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 300000,
        "minAge": 18,
        "maxAge": 65,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "nsap-nbfbs",
        "slug": "national-family-benefit-scheme-nfbs",
        "name": "NFBS (National Family Benefit Scheme)",
        "nameHi": "राष्ट्रीय पारिवारिक लाभ योजना (एनएफबीएस)",
        "category": "Social Justice",
        "categoryHi": "सामाजिक न्याय एवं अधिकारिता",
        "jurisdiction": "central",
        "ministry": "Ministry of Rural Development (NSAP)",
        "benefitOneLine": "One-time lump sum grant of ₹20,000 to BPL household upon the death of the primary breadwinner.",
        "benefitOneLineHi": "बीपीएल परिवार के मुख्य कमाऊ सदस्य की मृत्यु पर ₹20,000 की एकमुश्त आपातकालीन सहायता।",
        "benefits": [
            "₹20,000 one-time financial grant deposited via DBT into surviving spouse or adult family member account",
            "Provides immediate financial survival buffer following bereavement"
        ],
        "eligibility": [
            "Death of primary breadwinner (male or female) between 18 and 59 years of age",
            "Household must be below poverty line (BPL)"
        ],
        "documents": [
            "Death Certificate of the primary breadwinner",
            "Age proof showing deceased was between 18 and 59 years at death",
            "BPL Ration Card or certified income certificate",
            "Bank Account Passbook of the surviving claimant"
        ],
        "officialUrl": "https://nsap.nic.in",
        "targetOccupations": ["all"],
        "maxIncomeInr": 100000,
        "minAge": 18,
        "maxAge": 100,
        "requiresBplOrScSt": True,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    },
    {
        "id": "pm-daksh",
        "slug": "pm-daksh-yojana-skill-development",
        "name": "PM-DAKSH (Pradhan Mantri Dakshta Aur Kushalta Sampann Hitgrahi)",
        "nameHi": "पीएम-दक्ष योजना (कौशल विकास एवं प्रशिक्षण)",
        "category": "Social Justice",
        "categoryHi": "सामाजिक न्याय एवं अधिकारिता",
        "jurisdiction": "central",
        "ministry": "Ministry of Social Justice and Empowerment",
        "benefitOneLine": "100% free multi-skill training with ₹1,500/month stipend and job placement for SC, OBC, and sanitation workers.",
        "benefitOneLineHi": "एससी, ओबीसी व सफाई कर्मचारियों को ₹1,500 मासिक भत्ते के साथ निःशुल्क कौशल प्रशिक्षण।",
        "benefits": [
            "Up-skilling/Re-skilling (32 to 80 hours) with ₹2,500 stipend on 80% attendance",
            "Short-term training (up to 4 months) with ₹1,500 per month stipend",
            "Entrepreneurship Development Programmes (EDP) with credit linkages"
        ],
        "eligibility": [
            "Target group: Scheduled Castes (SC), OBCs (annual income < ₹3 Lakh), EBCs, DNTs, and Safai Karamcharis (including waste pickers)"
        ],
        "documents": [
            "Caste Certificate (for SC/OBC)",
            "Income Certificate or Safai Karamchari ID",
            "Aadhaar Card",
            "Bank Passbook"
        ],
        "officialUrl": "https://pmdaksh.dosje.gov.in",
        "targetOccupations": ["unemployed_jobseeker", "artisan_craftsperson", "agricultural_laborer"],
        "maxIncomeInr": 300000,
        "minAge": 18,
        "maxAge": 45,
        "requiresBplOrScSt": False,
        "verificationStatus": "VERIFIED",
        "verifiedDate": "2026-03-15"
    }
]

def main():
    target_path = Path(__file__).resolve().parent.parent / "app" / "db" / "fixtures" / "curated_50_schemes.json"
    with open(target_path, "w", encoding="utf-8") as f:
        json.dump(SCHEMES, f, indent=2, ensure_ascii=False)
    print(f"Successfully generated {len(SCHEMES)} curated, verifiable government schemes at {target_path}")

if __name__ == "__main__":
    main()
