"""FastAPI server for the World Cup 2026 predictor."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import fifa_client
from .data_loader import build_simulator, load_json, team_directory
from .fifa_stats import load_tournament

app = FastAPI(
    title="MonteCup — World Cup 2026 Predictor",
    description=(
        "Monte Carlo tournament simulator powered by Elo ratings, "
        "Poisson goal models, player squad modifiers, and live FIFA API data."
    ),
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SimulateRequest(BaseModel):
    n_sims: int = Field(default=3000, ge=100, le=25000)
    seed: int | None = 42
    use_live: bool = True


class MatchRequest(BaseModel):
    home_id: str
    away_id: str


def _named(probs: dict[str, float], names: dict[str, str]) -> list[dict[str, Any]]:
    return [
        {
            "id": tid,
            "name": names.get(tid, tid),
            "probability": prob,
            "pct": round(prob * 100, 2),
        }
        for tid, prob in probs.items()
    ]


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/teams")
def teams() -> list[dict[str, Any]]:
    return team_directory()


@app.get("/api/groups")
def groups() -> dict[str, Any]:
    group_map = load_json("groups.json")["groups"]
    by_id = {t["id"]: t for t in team_directory()}
    return {
        g: [by_id[tid] for tid in tids if tid in by_id]
        for g, tids in group_map.items()
    }


@app.get("/api/players")
def players(team: str | None = Query(default=None)) -> list[dict[str, Any]]:
    data = load_json("players.json")["players"]
    if team:
        data = [p for p in data if p["team"] == team.upper()]
    return sorted(data, key=lambda p: -p["rating"])


@app.get("/api/fifa/tournament")
def fifa_tournament(refresh: bool = Query(default=False)) -> dict[str, Any]:
    """Live FIFA World Cup 2026 matches, standings, and bracket."""
    if refresh:
        fifa_client.clear_cache()
    try:
        return load_tournament()
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.get("/api/fifa/matches")
def fifa_matches(
    stage: str | None = Query(default=None),
    status: str | None = Query(default=None),
    refresh: bool = False,
) -> dict[str, Any]:
    data = fifa_tournament(refresh=refresh)
    matches = data["matches"]
    if stage:
        matches = [m for m in matches if m["stage"].lower() == stage.lower()]
    if status:
        matches = [m for m in matches if m["status"] == status.lower()]
    return {
        "fetched_at": data["fetched_at"],
        "source": data["source"],
        "count": len(matches),
        "matches": matches,
    }


@app.get("/api/fifa/standings")
def fifa_standings(refresh: bool = False) -> dict[str, Any]:
    data = fifa_tournament(refresh=refresh)
    return {
        "fetched_at": data["fetched_at"],
        "source": data["source"],
        "standings": data["standings"],
    }


@app.get("/api/fifa/bracket")
def fifa_bracket(refresh: bool = False) -> dict[str, Any]:
    data = fifa_tournament(refresh=refresh)
    return {
        "fetched_at": data["fetched_at"],
        "source": data["source"],
        "bracket": data["bracket"],
        "remaining": data["remaining"],
    }


@app.get("/api/fifa/live")
def fifa_live(refresh: bool = True) -> dict[str, Any]:
    if refresh:
        fifa_client.clear_cache()
    data = fifa_tournament(refresh=False)
    return {
        "fetched_at": data["fetched_at"],
        "source": data["source"],
        "live": data["live"],
        "remaining": data["remaining"],
        "counts": data["counts"],
    }


@app.get("/api/fifa/match/{id_stage}/{id_match}")
def fifa_match_detail(id_stage: str, id_match: str) -> dict[str, Any]:
    try:
        raw = fifa_client.fetch_match_detail(id_stage, id_match)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    from .fifa_stats import normalize_match

    return {"raw_keys": list(raw.keys()), "match": normalize_match(raw), "detail": raw}


@app.post("/api/match")
def match_prediction(body: MatchRequest) -> dict[str, Any]:
    sim = build_simulator()
    if body.home_id not in sim.teams or body.away_id not in sim.teams:
        raise HTTPException(status_code=404, detail="Unknown team id")
    return sim.match_probs(body.home_id.upper(), body.away_id.upper())


@app.post("/api/simulate")
def simulate(body: SimulateRequest) -> dict[str, Any]:
    sim = build_simulator(seed=body.seed)
    names = {t.id: t.name for t in sim.teams.values()}
    live_meta: dict[str, Any] | None = None

    if body.use_live:
        try:
            tournament = load_tournament()
            result = sim.simulate_from_live(
                tournament["bracket"],
                n_sims=body.n_sims,
            )
            live_meta = {
                "conditioned_on_fifa": True,
                "fetched_at": tournament["fetched_at"],
                "finished_matches": tournament["counts"]["finished"],
                "remaining_matches": tournament["counts"]["remaining"],
                "remaining": [
                    {
                        "stage": m["stage"],
                        "home": m["home"]["id"],
                        "away": m["away"]["id"],
                        "status": m["status"],
                    }
                    for m in tournament["remaining"]
                ],
            }
            model_name = "Live FIFA + Monte Carlo"
            model_desc = (
                "Predictions conditioned on official FIFA results "
                f"({tournament['counts']['finished']} matches locked). "
                "Remaining knockout ties are simulated with Poisson × Elo × squad stats."
            )
        except RuntimeError:
            result = sim.simulate(n_sims=body.n_sims)
            model_name = "Monte Carlo + Poisson + Elo"
            model_desc = (
                "FIFA live feed unavailable — full pre-tournament simulation. "
                "Each match draws Poisson goals from Elo + squad modifiers."
            )
    else:
        result = sim.simulate(n_sims=body.n_sims)
        model_name = "Monte Carlo + Poisson + Elo (pre-tournament)"
        model_desc = (
            "Full 48-team path replayed from scratch (ignores live FIFA results)."
        )

    return {
        "n_sims": result.n_sims,
        "model": {"name": model_name, "description": model_desc},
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


@app.get("/api/simulate")
def simulate_get(
    n_sims: int = Query(default=3000, ge=100, le=25000),
    seed: int | None = 42,
    use_live: bool = True,
) -> dict[str, Any]:
    return simulate(SimulateRequest(n_sims=n_sims, seed=seed, use_live=use_live))
