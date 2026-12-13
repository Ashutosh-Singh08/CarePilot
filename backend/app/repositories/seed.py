import json
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import FIXTURES_DIR
from app.models.db_models import Clinic, ConsentRecord, DemoState, User, UserPreference


DEMO_USER_ID = "00000000-0000-0000-0000-000000000001"


async def seed_initial_data(db: AsyncSession) -> None:
    """Idempotently seed demo user, consent, demo state, and synthetic clinics."""
    user = await db.get(User, DEMO_USER_ID)
    if not user:
        user = User(
            id=DEMO_USER_ID,
            display_name="Aarav (Demo User)",
            preferred_language="en",
            timezone="Asia/Kolkata",
            is_demo_user=True,
        )
        db.add(user)
        db.add(
            ConsentRecord(
                user_id=DEMO_USER_ID,
                purpose="symptom_navigation_demo",
                granted=True,
                retention_days=90,
            )
        )
        db.add(
            UserPreference(
                user_id=DEMO_USER_ID,
                max_budget_paise=50000,
                preferred_after_hour=19,
                preferred_date="2026-12-13",
                max_distance_km=3.0,
                preferred_language="en",
                consultation_mode="in_person",
                location_label="Indiranagar, Bengaluru",
            )
        )

    demo_state = await db.get(DemoState, "singleton")
    if not demo_state:
        db.add(DemoState(id="singleton", simulated_hours_offset=0, follow_up_due=False))

    existing_clinics = (await db.execute(select(Clinic))).scalars().all()
    if not existing_clinics:
        with open(FIXTURES_DIR / "clinics" / "clinics.json", "r", encoding="utf-8") as f:
            clinics_data = json.load(f)
        for c in clinics_data:
            db.add(
                Clinic(
                    slug=c["slug"],
                    name=c["name"],
                    facility_type=c["facility_type"],
                    professional_type=c["professional_type"],
                    specialties=c.get("specialties", []),
                    consultation_mode=c["consultation_mode"],
                    consultation_fee_paise=c["consultation_fee_paise"],
                    registration_fee_paise=c.get("registration_fee_paise", 0),
                    estimated_travel_paise=c.get("estimated_travel_paise"),
                    excluded_expenses=c.get("excluded_expenses", []),
                    distance_km=c["distance_km"],
                    area=c["area"],
                    address=c["address"],
                    open_hour=c["open_hour"],
                    close_hour=c["close_hour"],
                    hours_label=c["hours_label"],
                    slots=c.get("slots", []),
                    languages=c.get("languages", ["en"]),
                    average_rating=c.get("average_rating", 4.0),
                    review_count=c.get("review_count", 0),
                    schemes_accepted=c.get("schemes_accepted", []),
                    is_synthetic=c.get("is_synthetic", True),
                    last_verified_date=c.get("last_verified_date", "2026-12-01"),
                )
            )

    await db.commit()
