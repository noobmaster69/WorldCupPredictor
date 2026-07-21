#!/usr/bin/env python3
"""Export FIFA + simulation JSON for GitHub Pages (static hosting)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from app.data_loader import build_simulator, load_json, team_directory  # noqa: E402
from app.fifa_client import clear_cache  # noqa: E402
from app.fifa_stats import load_tournament  # noqa: E402


def _named(probs: dict[str, float], names: dict[str, str]) -> list[dict]:
    return [
        {
            "id": tid,
            "name": names.get(tid, tid),
            "probability": prob,
            "pct": round(prob * 100, 2),
        }
        for tid, prob in probs.items()
    ]


def main() -> None:
    out = ROOT.parent / "frontend" / "public" / "data"
    out.mkdir(parents=True, exist_ok=True)

    clear_cache()
    print("Fetching FIFA tournament…")
    live_meta = None
    try:
        tournament = load_tournament()
    except RuntimeError as exc:
        print(f"FIFA fetch failed ({exc}); writing empty tournament shell")
        tournament = {
            "source": "offline",
            "fetched_at": None,
            "counts": {"total": 0, "finished": 0, "remaining": 0, "live": 0},
            "matches": [],
            "live": [],
            "remaining": [],
            "standings": {},
            "bracket": {},
        }

    print("Running live-conditioned simulation…")
    sim = build_simulator(seed=42)
    names = {t.id: t.name for t in sim.teams.values()}
    if tournament.get("bracket"):
        result = sim.simulate_from_live(tournament["bracket"], n_sims=4000)
        live_meta = {
            "conditioned_on_fifa": True,
            "fetched_at": tournament.get("fetched_at"),
            "finished_matches": tournament["counts"]["finished"],
            "remaining_matches": tournament["counts"]["remaining"],
            "remaining": [
                {
                    "stage": m["stage"],
                    "home": m["home"]["id"],
                    "away": m["away"]["id"],
                    "status": m["status"],
                }
                for m in tournament.get("remaining", [])
            ],
        }
        model = {
            "name": "Live FIFA + Monte Carlo",
            "description": (
                "Predictions conditioned on official FIFA results "
                f"({tournament['counts']['finished']} matches locked). "
                "Remaining knockout ties simulated with Poisson × Elo × squad stats."
            ),
        }
    else:
        result = sim.simulate(n_sims=4000)
        model = {
            "name": "Monte Carlo + Poisson + Elo",
            "description": "Full pre-tournament simulation (FIFA feed unavailable at export).",
        }

    sim_payload = {
        "n_sims": result.n_sims,
        "model": model,
        "live": live_meta,
        "champion": _named(result.champion, names),
        "finalist": _named(result.finalist, names),
        "semifinal": _named(result.semifinal, names),
        "quarterfinal": _named(result.quarterfinal, names),
        "round_of_16": _named(result.round_of_16, names),
        "round_of_32": _named(result.round_of_32, names),
        "group_qualify": _named(result.group_qualify, names),
        "showcase_match": result.match_preview,
    }

    teams = team_directory()
    groups_raw = load_json("groups.json")["groups"]
    by_id = {t["id"]: t for t in teams}
    groups = {
        g: [by_id[tid] for tid in tids if tid in by_id] for g, tids in groups_raw.items()
    }

    matchups = {}
    for a, b in [
        ("ESP", "ARG"),
        ("FRA", "ENG"),
        ("BRA", "FRA"),
        ("ENG", "ESP"),
        ("ARG", "FRA"),
        ("USA", "MEX"),
    ]:
        if a in sim.teams and b in sim.teams:
            matchups[f"{a}_{b}"] = sim.match_probs(a, b)

    (out / "tournament.json").write_text(json.dumps(tournament, indent=2))
    (out / "simulation.json").write_text(json.dumps(sim_payload, indent=2))
    (out / "teams.json").write_text(json.dumps(teams, indent=2))
    (out / "groups.json").write_text(json.dumps(groups, indent=2))
    (out / "matchups.json").write_text(json.dumps(matchups, indent=2))
    (out / "meta.json").write_text(
        json.dumps(
            {
                "mode": "static",
                "note": "Generated for GitHub Pages. Rebuild the site to refresh FIFA data.",
                "n_sims": sim_payload.get("n_sims"),
                "fifa_fetched_at": tournament.get("fetched_at"),
            },
            indent=2,
        )
    )
    print(f"Wrote static data → {out}")


if __name__ == "__main__":
    main()
