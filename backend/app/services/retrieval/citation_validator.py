def validate_citations_for_claims(claims: list[str], citations: list[dict]) -> dict:
    """Verify that clinical explanation claims are backed by retrieved reference passages.
    Suppresses unsupported claims rather than displaying unverified medical statements.
    """
    if not claims:
        return {"verified_claims": [], "suppressed_count": 0, "all_verified": True}

    if not citations:
        return {
            "verified_claims": [],
            "suppressed_count": len(claims),
            "all_verified": False,
        }

    corpus = " ".join(
        f"{c.get('title', '')} {c.get('passage_text', '')} {' '.join(c.get('topic_tags', []))}".lower()
        for c in citations
    )

    verified: list[str] = []
    suppressed = 0
    for claim in claims:
        tokens = [t.strip(".,()[]:;") for t in claim.lower().split() if len(t) > 4]
        if any(tok in corpus for tok in tokens):
            verified.append(claim)
        else:
            suppressed += 1

    return {
        "verified_claims": verified,
        "suppressed_count": suppressed,
        "all_verified": suppressed == 0,
    }
