from collections import defaultdict, deque
import time
from fastapi import HTTPException, status
from app.core.config import settings


class InMemoryRateLimiter:
    """Sliding-window per-user rate limiter for AI endpoints."""

    def __init__(self) -> None:
        self._requests: dict[int, deque[float]] = defaultdict(deque)

    def check(self, user_id: int) -> None:
        limit = settings.ai_rate_limit_per_minute
        if limit <= 0:
            return
        now = time.monotonic()
        window_start = now - 60.0
        timestamps = self._requests[user_id]
        while timestamps and timestamps[0] < window_start:
            timestamps.popleft()
        if len(timestamps) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="AI request rate limit exceeded. Please wait a moment before trying again.",
            )
        timestamps.append(now)

    def reset(self) -> None:
        self._requests.clear()


ai_rate_limiter = InMemoryRateLimiter()
