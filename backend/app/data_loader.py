"""Data loading helpers."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from .models.monte_carlo import TeamState, WorldCupSimulator
from .models.squad import squad_modifiers

DATA_DIR = Path(__file__).parent / "data"


@lru_cache(maxsize=1)
def load_json(name: str) -> dict[str, Any]:
    with open(DATA_DIR / name, encoding="utf-8") as f:
        return json.load(f)


def build_simulator(seed: int | None = 42) -> WorldCupSimulator:
    teams_raw = load_json("teams.json")["teams"]
    groups = load_json("groups.json")["groups"]
    players = load_json("players.json")["players"]
    mods = squad_modifiers(players)

    teams: dict[str, TeamState] = {}
    for t in teams_raw:
        m = mods.get(t["id"], {"squad_attack": 1.0, "squad_defense": 1.0})
        teams[t["id"]] = TeamState(
            id=t["id"],
            name=t["name"],
            elo=t["elo"],
            attack=t["attack"],
            defense=t["defense"],
            host_boost=t.get("host_boost", 0),
            squad_attack=m["squad_attack"],
            squad_defense=m["squad_defense"],
            fifa_rank=t.get("fifa_rank", 99),
        )

    return WorldCupSimulator(teams=teams, groups=groups, seed=seed)


def team_directory() -> list[dict[str, Any]]:
    teams = load_json("teams.json")["teams"]
    groups = load_json("groups.json")["groups"]
    players = load_json("players.json")["players"]
    mods = squad_modifiers(players)

    group_of = {
        tid: gname for gname, tids in groups.items() for tid in tids
    }
    stars = {}
    for p in players:
        stars.setdefault(p["team"], []).append(
            {
                "name": p["name"],
                "position": p["position"],
                "rating": p["rating"],
                "goals_per_90": p.get("goals_per_90", 0),
                "assists_per_90": p.get("assists_per_90", 0),
            }
        )

    out = []
    for t in teams:
        m = mods.get(t["id"], {"squad_attack": 1.0, "squad_defense": 1.0})
        out.append(
            {
                **t,
                "group": group_of.get(t["id"]),
                "squad_attack": round(m["squad_attack"], 3),
                "squad_defense": round(m["squad_defense"], 3),
                "key_players": sorted(
                    stars.get(t["id"], []),
                    key=lambda x: -x["rating"],
                )[:5],
            }
        )
    return sorted(out, key=lambda x: x["elo"], reverse=True)
