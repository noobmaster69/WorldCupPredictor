"""Squad-quality adjustments from player statistics."""

from __future__ import annotations

from collections import defaultdict
from typing import Any


def squad_modifiers(players: list[dict[str, Any]]) -> dict[str, dict[str, float]]:
    """
    Aggregate key player ratings into attack/defense multipliers per team.

    Attack leans on FW/MF goal+assist threat; defense on GK/DF ratings.
    Multipliers are centered near 1.0 so average squads stay neutral.
    """
    by_team: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for p in players:
        by_team[p["team"]].append(p)

    mods: dict[str, dict[str, float]] = {}
    attack_scores: list[float] = []
    defense_scores: list[float] = []
    raw: dict[str, tuple[float, float]] = {}

    for tid, squad in by_team.items():
        attackers = [p for p in squad if p["position"] in ("FW", "MF")]
        defenders = [p for p in squad if p["position"] in ("DF", "GK")]

        if attackers:
            threat = sum(
                p["rating"] * 0.6
                + p.get("goals_per_90", 0) * 40
                + p.get("assists_per_90", 0) * 30
                + p.get("xg_per_90", 0) * 25
                for p in attackers
            ) / len(attackers)
        else:
            threat = 70.0

        if defenders:
            shield = sum(p["rating"] for p in defenders) / len(defenders)
        else:
            # Infer from overall squad average when no DF/GK listed
            shield = sum(p["rating"] for p in squad) / len(squad)

        raw[tid] = (threat, shield)
        attack_scores.append(threat)
        defense_scores.append(shield)

    mean_att = sum(attack_scores) / len(attack_scores) if attack_scores else 75
    mean_def = sum(defense_scores) / len(defense_scores) if defense_scores else 75

    for tid, (threat, shield) in raw.items():
        # Soft scaling so stars move lambdas without breaking the model
        mods[tid] = {
            "squad_attack": 1.0 + (threat - mean_att) / 200.0,
            "squad_defense": 1.0 + (shield - mean_def) / 180.0,
        }

    return mods
