from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.routes import router as v1_router
from app.core.config import settings
from app.core.database import AsyncSessionLocal, Base, engine
from app.core.middleware import RateLimitAndIdempotencyMiddleware
from app.repositories.seed import seed_initial_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as db:
        await seed_initial_data(db)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0-demo",
    description="CarePilot AI Healthcare Navigator API (Non-clinical synthetic prototype)",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(RateLimitAndIdempotencyMiddleware)
app.include_router(v1_router, prefix=settings.API_V1_PREFIX)
