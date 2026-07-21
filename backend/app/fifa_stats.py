"""Normalize FIFA calendar data into standings, bracket, and live feeds."""

from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from . import fifa_client as fifa

# Our static roster ids ↔ common FIFA abbreviations that differ
ABBREV_ALIASES = {
    "KOR": "KOR",
    "RSA": "RSA",
    "CUW": "CUW",
    "IRN": "IRN",
    "COD": "COD",
    "CPV": "CPV",
    "TUR": "TUR",
}


def _locale_text(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, str):
        return value
    if isinstance(value, list) and value:
        item = value[0]
        if isinstance(item, dict):
            return item.get("Description") or item.get("Name")
        return str(item)
    if isinstance(value, dict):
        return value.get("Description") or value.get("Name")
    return str(value)


def _team_side(raw: dict[str, Any] | None, placeholder: str | None) -> dict[str, Any]:
    raw = raw or {}
    abbr = raw.get("Abbreviation") or placeholder
    name = _locale_text(raw.get("TeamName")) or raw.get("ShortClubName") or abbr
    return {
        "id": abbr,
        "name": name,
        "score": raw.get("Score"),
        "penalty_score": raw.get("PenaltyScore") if "PenaltyScore" in raw else None,
        "picture": raw.get("PictureUrl"),
    }


def status_label(code: int | None) -> str:
    mapping = {
        fifa.STATUS_FINISHED: "finished",
        fifa.STATUS_NOT_STARTED: "scheduled",
        fifa.STATUS_LIVE: "live",
        fifa.STATUS_EXTRA_TIME: "live",
        fifa.STATUS_PENALTIES: "live",
        fifa.STATUS_SUSPENDED: "suspended",
        fifa.STATUS_ABANDONED: "abandoned",
    }
    return mapping.get(code if code is not None else -1, "unknown")


def normalize_match(raw: dict[str, Any]) -> dict[str, Any]:
    home = _team_side(raw.get("Home") or raw.get("HomeTeam"), raw.get("PlaceHolderA"))
    away = _team_side(raw.get("Away") or raw.get("AwayTeam"), raw.get("PlaceHolderB"))
    status = raw.get("MatchStatus")
    stage = _locale_text(raw.get("StageName")) or "Unknown"
    group_raw = raw.get("GroupName")
    group = _locale_text(group_raw) if group_raw not in (None, [], "") else None
    if group and group.startswith("Group "):
        group_letter = group.replace("Group ", "").strip()
    else:
        group_letter = group if group and group != "[]" else None
        group = group if group and group != "[]" else None

    winner = None
    hp = raw.get("HomeTeamPenaltyScore")
    ap = raw.get("AwayTeamPenaltyScore")
    if hp is not None:
        home["penalty_score"] = hp
    if ap is not None:
        away["penalty_score"] = ap

    if status == fifa.STATUS_FINISHED and home["score"] is not None and away["score"] is not None:
        if home["score"] > away["score"]:
            winner = home["id"]
        elif away["score"] > home["score"]:
            winner = away["id"]
        elif hp is not None and ap is not None:
            if hp > ap:
                winner = home["id"]
            elif ap > hp:
                winner = away["id"]
        # FIFA Winner field when present
        if not winner and raw.get("Winner"):
            winner = str(raw["Winner"])

    return {
        "id": raw.get("IdMatch"),
        "id_stage": raw.get("IdStage"),
        "id_competition": raw.get("IdCompetition"),
        "id_season": raw.get("IdSeason"),
        "match_number": raw.get("MatchNumber"),
        "date": raw.get("Date"),
        "local_date": raw.get("LocalDate"),
        "match_time": raw.get("MatchTime"),
        "status_code": status,
        "status": status_label(status),
        "stage": stage,
        "group": group_letter,
        "group_name": group,
        "home": home,
        "away": away,
        "winner": winner,
        "venue": _locale_text((raw.get("Stadium") or {}).get("Name"))
        if isinstance(raw.get("Stadium"), dict)
        else None,
        "attendance": raw.get("Attendance"),
    }


def load_tournament() -> dict[str, Any]:
    raw_matches = fifa.fetch_calendar_matches()
    matches = [normalize_match(m) for m in raw_matches]
    matches.sort(key=lambda m: (m.get("date") or "", m.get("match_number") or 0))

    live_now = []
    try:
        live_now = [normalize_match(m) for m in fifa.fetch_live_now()]
    except RuntimeError:
        live_now = [m for m in matches if m["status"] == "live"]

    standings = compute_standings(matches)
    bracket = build_bracket(matches)
    remaining = [m for m in matches if m["status"] in ("scheduled", "live", "unknown")]
    finished = [m for m in matches if m["status"] == "finished"]

    return {
        "source": "api.fifa.com",
        "competition_id": fifa.ID_COMPETITION,
        "season_id": fifa.ID_SEASON,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "counts": {
            "total": len(matches),
            "finished": len(finished),
            "remaining": len(remaining),
            "live": len(live_now),
        },
        "matches": matches,
        "live": live_now,
        "remaining": remaining,
        "standings": standings,
        "bracket": bracket,
    }


def compute_standings(matches: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    tables: dict[str, dict[str, dict[str, Any]]] = defaultdict(dict)

    def row(group: str, team_id: str, name: str) -> dict[str, Any]:
        if team_id not in tables[group]:
            tables[group][team_id] = {
                "id": team_id,
                "name": name,
                "played": 0,
                "wins": 0,
                "draws": 0,
                "losses": 0,
                "gf": 0,
                "ga": 0,
                "gd": 0,
                "points": 0,
            }
        return tables[group][team_id]

    for m in matches:
        if m["stage"] != "First Stage" or m["status"] != "finished":
            continue
        group = m.get("group")
        if not group:
            continue
        h, a = m["home"], m["away"]
        if h["id"] is None or a["id"] is None or h["score"] is None or a["score"] is None:
            continue
        hr = row(group, h["id"], h["name"] or h["id"])
        ar = row(group, a["id"], a["name"] or a["id"])
        hr["played"] += 1
        ar["played"] += 1
        hr["gf"] += h["score"]
        hr["ga"] += a["score"]
        ar["gf"] += a["score"]
        ar["ga"] += h["score"]
        if h["score"] > a["score"]:
            hr["wins"] += 1
            ar["losses"] += 1
            hr["points"] += 3
        elif a["score"] > h["score"]:
            ar["wins"] += 1
            hr["losses"] += 1
            ar["points"] += 3
        else:
            hr["draws"] += 1
            ar["draws"] += 1
            hr["points"] += 1
            ar["points"] += 1

    out: dict[str, list[dict[str, Any]]] = {}
    for group, rows in tables.items():
        ranked = list(rows.values())
        for r in ranked:
            r["gd"] = r["gf"] - r["ga"]
        ranked.sort(key=lambda r: (r["points"], r["gd"], r["gf"]), reverse=True)
        for i, r in enumerate(ranked, start=1):
            r["rank"] = i
        out[group] = ranked
    return dict(sorted(out.items()))


STAGE_ORDER = [
    "Round of 32",
    "Round of 16",
    "Quarter-final",
    "Semi-final",
    "Bronze final",
    "Final",
]


def build_bracket(matches: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    bracket: dict[str, list[dict[str, Any]]] = {s: [] for s in STAGE_ORDER}
    for m in matches:
        stage = m["stage"]
        if stage in bracket:
            bracket[stage].append(m)
    for stage in bracket:
        bracket[stage].sort(key=lambda m: m.get("match_number") or 0)
    return bracket


def known_knockout_winners(matches: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Finished knockout ties with a resolved winner — used to condition the sim."""
    out = []
    for m in matches:
        if m["stage"] == "First Stage":
            continue
        if m["status"] != "finished" or not m.get("winner"):
            continue
        out.append(
            {
                "stage": m["stage"],
                "home_id": m["home"]["id"],
                "away_id": m["away"]["id"],
                "winner": m["winner"],
                "score": [m["home"]["score"], m["away"]["score"]],
            }
        )
    return out
