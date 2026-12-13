import time
from collections import defaultdict, deque
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings


class RateLimitAndIdempotencyMiddleware(BaseHTTPMiddleware):
    """Provides sliding-window rate limiting and Idempotency-Key support for POST requests.
    Logs only redacted metadata (no request/response medical bodies).
    """

    def __init__(self, app):
        super().__init__(app)
        self._requests: dict[str, deque[float]] = defaultdict(deque)
        self._idempotency_cache: dict[str, tuple[int, bytes, str]] = {}

    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        window = self._requests[client_ip]

        while window and now - window[0] > 60.0:
            window.popleft()

        if len(window) >= settings.RATE_LIMIT_PER_MINUTE:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded. Please wait a moment before retrying."},
            )
        window.append(now)

        idem_key = request.headers.get("Idempotency-Key")
        cache_key = f"{request.method}:{request.url.path}:{idem_key}" if idem_key and request.method == "POST" else None
        if cache_key and cache_key in self._idempotency_cache:
            status_code, body, media_type = self._idempotency_cache[cache_key]
            return Response(
                content=body,
                status_code=status_code,
                media_type=media_type,
                headers={"X-Idempotent-Replay": "true"},
            )

        response = await call_next(request)

        if cache_key and response.status_code < 500:
            body_chunks = [chunk async for chunk in response.body_iterator]
            full_body = b"".join(body_chunks)
            media_type = response.media_type or "application/json"
            self._idempotency_cache[cache_key] = (response.status_code, full_body, media_type)
            return Response(
                content=full_body,
                status_code=response.status_code,
                headers=dict(response.headers),
                media_type=media_type,
            )

        return response
