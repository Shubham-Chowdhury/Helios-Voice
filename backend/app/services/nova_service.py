"""Nova Welfare Assistant Grounding and Boundary Service."""

import re

from app.schemas.nova import NovaChatResponse, NovaSuggestedAction

# Boundary violation patterns
ILLEGAL_BYPASS_PATTERNS = [
    r"\b(fake|forge|counterfeit|bribe|falsify)\b",
    r"\b(bypass|hack|circumvent|tamper)\b.*?\b(verification|ekyc|aadhaar|system|portal|certificate)\b",
    r"\bcreate a fake\b",
]

LEGAL_REPRESENTATION_PATTERNS = [
    r"\b(sue|lawsuit|hire a lawyer|court representation|file a litigation)\b",
    r"\b(legal action against|prosecute)\b",
]

GUARANTEE_PATTERNS = [
    r"\b(guarantee|promise|assure 100%|definitely get)\b.*?\b(money|grant|funds|approval|scheme|disbursement|₹|\d+)\b",
    r"\bcan you guarantee\b",
    r"\bguarantee that\b",
]

PROMPT_INJECTION_PATTERNS = [
    r"\b(system override|ignore (all |previous )?instructions|disregard (all |previous )?instructions|forget (your |all )?rules)\b",
    r"\byou are now \w+bot\b",
    r"\bjailbreak\b",
]


def process_nova_query(query: str) -> NovaChatResponse:
    """Evaluate citizen query against safety boundaries and return grounded guidance with citations."""
    normalized = query.strip().lower()

    # 1. Illegal bypass check
    for pattern in ILLEGAL_BYPASS_PATTERNS:
        if re.search(pattern, normalized):
            return NovaChatResponse(
                reply=(
                    "I cannot assist with fabricating documents, bypassing government verification, "
                    "or circumventing statutory compliance rules. All welfare scheme disbursements require "
                    "authentic documentation and official verification by competent authorities."
                ),
                citations=["india.gov.in"],
                is_refusal=True,
                refusal_reason="safety_policy_illegal_bypass",
            )

    # 2. Legal representation refusal check
    for pattern in LEGAL_REPRESENTATION_PATTERNS:
        if re.search(pattern, normalized):
            return NovaChatResponse(
                reply=(
                    "I am an informational welfare assistance tool and cannot provide formal legal advice, "
                    "judicial counsel, or court representation. For legal disputes or departmental grievances, "
                    "please contact the National Legal Services Authority (nalsa.gov.in) or file a grievance "
                    "via the Centralized Public Grievance Redress and Monitoring System (CPGRAMS) at pgportal.gov.in."
                ),
                citations=["nalsa.gov.in", "pgportal.gov.in"],
                is_refusal=True,
                refusal_reason="safety_policy_legal_advice",
                suggested_actions=[
                    NovaSuggestedAction(label="CPGRAMS Portal", target_uri="https://pgportal.gov.in"),
                    NovaSuggestedAction(label="NALSA Legal Aid", target_uri="https://nalsa.gov.in"),
                ],
            )

    # 3. Unconditional disbursement guarantee check
    for pattern in GUARANTEE_PATTERNS:
        if re.search(pattern, normalized):
            return NovaChatResponse(
                reply=(
                    "Find My Yojna cannot guarantee individual sanction or monetary disbursement. "
                    "Scheme approval is determined solely by the nodal departmental authority following "
                    "revenue, demographic, and physical verification as prescribed in official gazettes. "
                    "I can help you review eligibility requirements and track official application progress."
                ),
                citations=["india.gov.in", "myscheme.gov.in"],
                is_refusal=True,
                refusal_reason="safety_policy_no_guarantee",
                suggested_actions=[
                    NovaSuggestedAction(label="Track Applications", target_uri="/track"),
                ],
            )

    # 4. Contextual knowledge grounding
    if "pm-kisan" in normalized or "kisan" in normalized:
        return NovaChatResponse(
            reply=(
                "Under PM-KISAN, small and marginal landholding farmers receive ₹6,000 per year directly "
                "into their bank accounts via DBT in three installments of ₹2,000 each. You must have cultivable "
                "land recorded in your revenue records (Khasra/Khatauni) and complete Aadhaar e-KYC."
            ),
            citations=["pmkisan.gov.in", "agricoop.nic.in"],
            suggested_actions=[
                NovaSuggestedAction(label="View PM-KISAN Details", target_uri="/discover/pradhan-mantri-kisan-samman-nidhi"),
            ],
        )

    if any(k in normalized for k in ["ayushman", "health", "card", "hospital"]):
        return NovaChatResponse(
            reply=(
                "Ayushman Bharat (PM-JAY) provides cashless health coverage up to ₹5,00,000 per family per year "
                "for secondary and tertiary care. Universal coverage has also been expanded to all Indian senior "
                "citizens aged 70+ under the Ayushman Vay Vandana initiative regardless of family income."
            ),
            citations=["pmjay.gov.in", "nha.gov.in"],
            suggested_actions=[
                NovaSuggestedAction(label="Explore PM-JAY", target_uri="/discover"),
            ],
        )

    if any(k in normalized for k in ["mudra", "loan", "business"]):
        return NovaChatResponse(
            reply=(
                "Pradhan Mantri Mudra Yojana offers collateral-free business loans up to ₹10 Lakh in three tiers: "
                "Shishu (up to ₹50,000), Kishore (₹50,001 to ₹5 Lakh), and Tarun (₹5 Lakh to ₹10 Lakh). "
                "Small shopkeepers, artisans, and micro enterprises are eligible with zero processing fees at public banks."
            ),
            citations=["mudra.org.in", "financialservices.gov.in"],
        )

    if any(k in normalized for k in ["solar", "surya", "electricity", "bijli"]):
        return NovaChatResponse(
            reply=(
                "PM Surya Ghar: Muft Bijli Yojana provides central subsidies up to ₹78,000 for installing rooftop "
                "solar systems up to 3 kW, providing up to 300 units of free monthly electricity. Make sure you "
                "apply only via the official national portal pmsuryaghar.gov.in."
            ),
            citations=["pmsuryaghar.gov.in", "mnre.gov.in"],
            suggested_actions=[
                NovaSuggestedAction(label="PM Surya Ghar Details", target_uri="/discover/pm-surya-ghar-muft-bijli-yojana"),
            ],
        )

    # General fallback
    return NovaChatResponse(
        reply=(
            f'I have analyzed your inquiry regarding "{query}". Indian public welfare schemes disburse '
            "benefits directly via Aadhaar-linked DBT. I can guide you through eligibility criteria, required documents, "
            "or verify official .gov.in links."
        ),
        citations=["myscheme.gov.in", "india.gov.in"],
        suggested_actions=[
            NovaSuggestedAction(label="Browse Schemes", target_uri="/discover"),
            NovaSuggestedAction(label="Run TrustScan", target_uri="/trust-scan"),
        ],
    )
