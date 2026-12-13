import json
import os
import httpx

from app.services.extraction.extractor import extract_facts_from_text


class LLMProviderAdapter:
    """Provider-independent LLM adapter.
    Never makes safety or urgency decisions; only assists with NLU extraction and plain-language summaries.
    Automatically falls back to deterministic extraction when in demo mode or when keys/providers are unavailable.
    """

    def __init__(self) -> None:
        self.provider = os.getenv("LLM_PROVIDER", "demo").lower()
        self.openai_key = os.getenv("OPENAI_API_KEY", "")
        self.gemini_key = os.getenv("GEMINI_API_KEY", "")

    async def extract_structured_facts(
        self, text: str, existing: dict | None = None, question_id: str | None = None
    ) -> dict:
        if self.provider == "demo" or (not self.openai_key and not self.gemini_key):
            return extract_facts_from_text(text, existing, question_id)

        try:
            if self.provider == "openai" and self.openai_key:
                return await self._call_openai_json(text, existing, question_id)
            if self.provider == "gemini" and self.gemini_key:
                return await self._call_gemini_json(text, existing, question_id)
        except Exception:
            # Graceful fallback per Section 14 Failure Handling
            pass

        return extract_facts_from_text(text, existing, question_id)

    async def _call_openai_json(self, text: str, existing: dict | None, question_id: str | None) -> dict:
        prompt = (
            "Extract patient-reported symptoms into JSON with keys: symptoms, onset, duration, "
            "severity, frequency, modifiers, associated_symptoms, explicit_negatives, medications, "
            "medical_history, unknowns. Never treat missing info as negative. Input: " + text
        )
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {self.openai_key}"},
                json={
                    "model": "gpt-4o-mini",
                    "response_format": {"type": "json_object"},
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            return {**(existing or {}), **parsed}

    async def _call_gemini_json(self, text: str, existing: dict | None, question_id: str | None) -> dict:
        prompt = (
            "Extract patient-reported symptoms into JSON with keys: symptoms, onset, duration, "
            "severity, frequency, modifiers, associated_symptoms, explicit_negatives, medications, "
            "medical_history, unknowns. Never treat missing info as negative. Input: " + text
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={self.gemini_key}"
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(
                url,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
            )
            resp.raise_for_status()
            content = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(content)
            return {**(existing or {}), **parsed}


llm_adapter = LLMProviderAdapter()
