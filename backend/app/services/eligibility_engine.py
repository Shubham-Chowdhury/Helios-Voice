"""Deterministic, source-backed Welfare Eligibility Evaluation Engine."""

from datetime import UTC, datetime
from typing import Any

from app.models.scheme import SchemeRecord
from app.schemas.eligibility import (
    CriteriaEvaluationItem,
    MissingInformationItem,
    SchemeEligibilityMatch,
)
from app.schemas.profile import UserDemographics

ENGINE_VERSION = "2.4.0-determ-rule"

INCOME_BRACKET_RANKS = {
    "below_1_lakh": 1,
    "1_to_2_5_lakh": 2,
    "2_5_to_5_lakh": 3,
    "5_to_8_lakh": 4,
    "above_5_lakh": 4,
    "above_8_lakh": 5,
}

CATEGORY_NORMALIZATION = {
    "general": "general",
    "gen": "general",
    "सामान्य": "general",
    "obc": "obc",
    "अन्य पिछड़ा वर्ग": "obc",
    "sc": "sc",
    "अनुसूचित जाति": "sc",
    "st": "st",
    "अनुसूचित जनजाति": "st",
}


def _normalize_category(val: Any) -> str | None:
    if val is None:
        return None
    s = str(val).strip().lower()
    return CATEGORY_NORMALIZATION.get(s, s)


def _compare_values(user_val: Any, operator: str, expected_val: Any) -> bool:
    if user_val is None:
        return False

    try:
        if operator == "equals":
            return str(user_val).lower() == str(expected_val).lower()

        elif operator == "in":
            if isinstance(expected_val, list):
                return str(user_val).lower() in [str(x).lower() for x in expected_val]
            return str(user_val).lower() == str(expected_val).lower()

        elif operator == "contains":
            if isinstance(user_val, list):
                return str(expected_val).lower() in [str(x).lower() for x in user_val]
            return str(expected_val).lower() in str(user_val).lower()

        elif operator in ("less_than", "less_than_or_equal", "greater_than", "greater_than_or_equal"):
            # Handle income bracket comparison
            if str(user_val) in INCOME_BRACKET_RANKS and str(expected_val) in INCOME_BRACKET_RANKS:
                u_rank = INCOME_BRACKET_RANKS[str(user_val)]
                e_rank = INCOME_BRACKET_RANKS[str(expected_val)]
                if operator == "less_than":
                    return u_rank < e_rank
                elif operator == "less_than_or_equal":
                    return u_rank <= e_rank
                elif operator == "greater_than":
                    return u_rank > e_rank
                elif operator == "greater_than_or_equal":
                    return u_rank >= e_rank

            # Numeric comparison
            u_num = float(user_val)
            e_num = float(expected_val)
            if operator == "less_than":
                return u_num < e_num
            elif operator == "less_than_or_equal":
                return u_num <= e_num
            elif operator == "greater_than":
                return u_num > e_num
            elif operator == "greater_than_or_equal":
                return u_num >= e_num

        elif operator == "between" and isinstance(expected_val, (list, tuple)) and len(expected_val) == 2:
            u_num = float(user_val)
            return float(expected_val[0]) <= u_num <= float(expected_val[1])

        return False
    except (ValueError, TypeError):
        return False


def evaluate_scheme(scheme: SchemeRecord, demographics: UserDemographics, user_id: str | None = None) -> SchemeEligibilityMatch:
    """Deterministically evaluates citizen profile against scheme criteria rules."""
    user_dict = demographics.model_dump()
    rules = scheme.eligibility_rules or []

    # If no explicit structured rules in scheme, construct default baseline rules
    if not rules:
        if scheme.target_audience:
            rules.append({
                "criterionId": "crit-occupation",
                "field": "occupation",
                "label": "Occupation Category",
                "description": f"Target audience: {', '.join(scheme.target_audience)}",
                "operator": "in",
                "expectedValue": scheme.target_audience,
                "isMandatory": True,
            })
        if scheme.state and scheme.state != "All India":
            rules.append({
                "criterionId": "crit-state",
                "field": "state",
                "label": "State Domicile",
                "description": f"Must reside in {scheme.state}",
                "operator": "equals",
                "expectedValue": scheme.state,
                "isMandatory": True,
            })

    # Normalized user category and income
    user_cat = _normalize_category(
        user_dict.get("socialCategory") or user_dict.get("casteCategory") or user_dict.get("category")
    )
    user_income = user_dict.get("annualIncomeBracket") or user_dict.get("incomeBracket") or user_dict.get("income")

    # Statutory Scheme-level checks for SC/ST specific benefits
    is_sc_specific = (
        "-sc" in scheme.id.lower()
        or "(sc)" in scheme.title.lower()
        or "for sc" in scheme.title.lower()
        or "scheduled caste" in scheme.title.lower()
        or "अनुसूचित जाति" in scheme.title.lower()
    )

    evaluated_criteria: list[CriteriaEvaluationItem] = []
    missing_items: list[MissingInformationItem] = []
    has_failed_mandatory = False
    has_unknown_mandatory = False

    # Immediate hard exclusion: General category cannot receive SC-reserved schemes
    if is_sc_specific and user_cat == "general":
        has_failed_mandatory = True
        evaluated_criteria.append(
            CriteriaEvaluationItem(
                criterionId="statutory-sc-category-exclusion",
                criterionLabel="Social Category (SC Reservation)",
                expectedCondition="in ['sc']",
                userProvidedValue="general",
                status="failed",
                explanation="Condition not met: This scheme is strictly reserved for Scheduled Caste (SC) applicants. General category citizens are statutorily ineligible.",
                isMandatory=True,
            )
        )

    for rule in rules:
        cid = rule.get("criterionId", f"rule-{len(evaluated_criteria)+1}")
        field = rule.get("field", "")
        label = rule.get("label", field.replace("_", " ").title())
        desc = rule.get("description", "")
        op = rule.get("operator", "equals")
        expected = rule.get("expectedValue")
        is_mandatory = rule.get("isMandatory", True)

        # Multi-alias field resolution
        if field in ("socialCategory", "casteCategory", "category"):
            user_val = user_cat
            # If scheme specifies SC in ID/title, category is ALWAYS mandatory
            if is_sc_specific:
                is_mandatory = True
                expected = ["sc"]
        elif field in ("annualIncomeBracket", "incomeBracket", "income"):
            user_val = user_income
        else:
            user_val = user_dict.get(field)

        # Check for missing demographic value
        if user_val is None:
            if is_mandatory:
                has_unknown_mandatory = True
                missing_items.append(
                    MissingInformationItem(
                        fieldKey=field,
                        fieldLabel=label,
                        promptQuestion=f"Please provide your {label.lower()} to evaluate eligibility.",
                        whyNeeded=f"Required for verifying scheme criterion '{desc}'.",
                        suggestedInputType="select" if isinstance(expected, list) else "text",
                        impactOnMatch="high" if is_mandatory else "medium",
                    )
                )
            evaluated_criteria.append(
                CriteriaEvaluationItem(
                    criterionId=cid,
                    criterionLabel=label,
                    expectedCondition=f"{op} {expected}",
                    userProvidedValue=None,
                    status="unknown",
                    explanation=f"Missing profile detail for '{label}'.",
                    isMandatory=is_mandatory,
                )
            )
            continue

        passed = _compare_values(user_val, op, expected)
        if passed:
            status = "passed"
            explanation = f"Satisfies condition: your {label} ({user_val}) matches required {expected}."
        else:
            status = "failed"
            explanation = f"Condition not met: your {label} ({user_val}) does not satisfy {op} {expected}."
            if is_mandatory:
                has_failed_mandatory = True

        evaluated_criteria.append(
            CriteriaEvaluationItem(
                criterionId=cid,
                criterionLabel=label,
                expectedCondition=f"{op} {expected}",
                userProvidedValue=user_val,
                status=status,
                explanation=explanation,
                isMandatory=is_mandatory,
            )
        )

    # State determination
    if has_failed_mandatory:
        state = "ineligible"
        confidence = 95.0
        reasons = [
            f"Failed mandatory criterion: {item.criterionLabel}"
            for item in evaluated_criteria
            if item.status == "failed" and item.isMandatory
        ]
        recommended = "Review other schemes that match your specific occupation and demographic background."
    elif has_unknown_mandatory:
        state = "insufficient_information"
        confidence = 50.0
        reasons = [
            f"Missing demographic details needed for {item.criterionLabel}"
            for item in evaluated_criteria
            if item.status == "unknown" and item.isMandatory
        ]
        recommended = "Complete additional fields in your profile to obtain a definitive eligibility match."
    else:
        # Check if any optional failed
        any_optional_failed = any(item.status == "failed" for item in evaluated_criteria)
        if any_optional_failed:
            state = "potentially_eligible"
            confidence = 75.0
            reasons = ["Satisfies all mandatory criteria; secondary criteria pending review."]
            recommended = "Verify with local nodal desk whether exemptions or waivers apply for non-mandatory items."
        else:
            state = "eligible"
            confidence = 95.0
            reasons = ["All verified statutory criteria satisfied based on provided demographic information."]
            recommended = "Proceed to assemble required documents and submit application on official portal."

    # Estimated benefit summary
    benefits = scheme.benefits or []
    est_benefit = None
    if benefits:
        first_b = benefits[0]
        if isinstance(first_b, dict):
            est_benefit = first_b.get("summary") or first_b.get("title")

    return SchemeEligibilityMatch(
        schemeId=scheme.id,
        schemeTitle=scheme.title,
        userId=user_id,
        state=state,
        confidenceScore=confidence,
        summaryReasons=reasons,
        evaluatedCriteria=evaluated_criteria,
        missingInformation=missing_items,
        estimatedBenefitSummary=est_benefit,
        officialRuleReference=scheme.official_source.get("guidelinesPdfUrl") if scheme.official_source else None,
        recommendedAction=recommended,
        evaluatedAt=datetime.now(UTC).isoformat(),
        engineVersion=ENGINE_VERSION,
        isSyntheticEvaluation=scheme.is_synthetic_record,
    )
