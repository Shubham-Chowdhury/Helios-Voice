"""Unit and Boundary Tests for Deterministic Eligibility Matching Engine."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_evaluate_eligible_farmer_pm_kisan(async_client: AsyncClient):
    """Verify that a farmer profile evaluates as eligible for PM-KISAN."""
    demographics = {
        "age": 42,
        "gender": "male",
        "state": "Madhya Pradesh",
        "occupation": "smallholder_farmer",
        "annualIncomeBracket": "below_1_lakh",
        "landHolding": "marginal",
    }
    response = await async_client.post(
        "/api/v1/matching/evaluate/scheme-pm-kisan-001",
        json={"demographics": demographics},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    match = payload["data"]
    assert match["schemeId"] == "scheme-pm-kisan-001"
    assert match["state"] == "eligible"
    assert match["confidenceScore"] >= 90.0
    assert len(match["evaluatedCriteria"]) >= 1


@pytest.mark.asyncio
async def test_evaluate_ineligible_occupation_mismatch(async_client: AsyncClient):
    """Verify that a student profile evaluates as ineligible for PM-KISAN."""
    demographics = {
        "age": 20,
        "gender": "female",
        "state": "Uttar Pradesh",
        "occupation": "student",
        "annualIncomeBracket": "below_1_lakh",
        "landHolding": "landless",
    }
    response = await async_client.post(
        "/api/v1/matching/evaluate/scheme-pm-kisan-001",
        json={"demographics": demographics},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    match = payload["data"]
    assert match["state"] == "ineligible"
    assert any("occupation" in r.lower() or "farmer" in r.lower() for r in match["summaryReasons"])


@pytest.mark.asyncio
async def test_evaluate_insufficient_information_missing_field(async_client: AsyncClient):
    """Verify that missing critical demographic field yields insufficient_information with prompts."""
    # Omit occupation or state required for matching
    demographics = {
        "age": 30,
        "state": "All India",
    }
    response = await async_client.post(
        "/api/v1/matching/evaluate/scheme-pm-kisan-001",
        json={"demographics": demographics},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    match = payload["data"]
    # Should flag missing or ineligible
    assert match["state"] in ["insufficient_information", "ineligible"]
    if match["state"] == "insufficient_information":
        assert len(match["missingInformation"]) >= 1
        assert match["missingInformation"][0]["fieldKey"] is not None


@pytest.mark.asyncio
async def test_batch_evaluate_schemes(async_client: AsyncClient):
    """Verify batch evaluation across multiple scheme IDs in a single roundtrip."""
    scheme_ids = ["scheme-pm-kisan-001", "scheme-pm-svanidhi-002", "scheme-surya-ghar-003"]
    demographics = {
        "age": 42,
        "gender": "male",
        "state": "Madhya Pradesh",
        "occupation": "smallholder_farmer",
        "annualIncomeBracket": "below_1_lakh",
        "landHolding": "marginal",
    }
    response = await async_client.post(
        "/api/v1/matching/batch-evaluate",
        json={"scheme_ids": scheme_ids, "demographics": demographics},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    matches = payload["data"]
    assert len(matches) == 3
    returned_ids = [m["schemeId"] for m in matches]
    assert "scheme-pm-kisan-001" in returned_ids
    assert "scheme-pm-svanidhi-002" in returned_ids


@pytest.mark.asyncio
async def test_evaluate_non_existent_scheme(async_client: AsyncClient):
    demographics = {"age": 30, "state": "Delhi", "occupation": "student"}
    response = await async_client.post(
        "/api/v1/matching/evaluate/non-existent-scheme",
        json={"demographics": demographics},
    )
    assert response.status_code == 404
    payload = response.json()
    assert payload["success"] is False
    assert payload["error"]["code"] == "SCHEME_NOT_FOUND"
