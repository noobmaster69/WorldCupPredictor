"""Client for FIFA's public World Cup API (api.fifa.com)."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

FIFA_BASE = "https://api.fifa.com/api/v3"
ID_COMPETITION = "17"
ID_SEASON = "285023"  # FIFA World Cup 26™

# FIFA MatchStatus codes observed in the wild
STATUS_FINISHED = 0
STATUS_NOT_STARTED = 1
STATUS_LIVE = 3
STATUS_EXTRA_TIME = 4
STATUS_PENALTIES = 5
STATUS_SUSPENDED = 7
STATUS_ABANDONED = 8

_USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

_cache: dict[str, tuple[float, Any]] = {}
_DEFAULT_TTL = 45.0


def _get(path: str, params: dict[str, Any] | None = None, ttl: float = _DEFAULT_TTL) -> Any:
    query = urllib.parse.urlencode(params or {})
    url = f"{FIFA_BASE}/{path.lstrip('/')}"
    if query:
        url = f"{url}?{query}"

    now = time.time()
    cached = _cache.get(url)
    if cached and now - cached[0] < ttl:
        return cached[1]

    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": _USER_AGENT,
            "Accept": "application/json",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"FIFA API HTTP {exc.code}: {body[:200]}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"FIFA API unreachable: {exc.reason}") from exc

    _cache[url] = (now, payload)
    return payload


def clear_cache() -> None:
    _cache.clear()


def fetch_calendar_matches(count: int = 500) -> list[dict[str, Any]]:
    data = _get(
        "calendar/matches",
        {
            "idCompetition": ID_COMPETITION,
            "idSeason": ID_SEASON,
            "language": "en",
            "count": count,
        },
    )
    return list(data.get("Results") or [])


def fetch_live_now() -> list[dict[str, Any]]:
    data = _get("live/football/now", {"language": "en"}, ttl=20.0)
    return list(data.get("Results") or [])


def fetch_match_detail(
    id_stage: str,
    id_match: str,
    *,
    id_competition: str = ID_COMPETITION,
    id_season: str = ID_SEASON,
) -> dict[str, Any]:
    return _get(
        f"live/football/{id_competition}/{id_season}/{id_stage}/{id_match}",
        {"language": "en"},
        ttl=20.0,
    )
