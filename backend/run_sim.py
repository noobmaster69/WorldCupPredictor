#!/usr/bin/env python3
"""CLI entry: run a tournament simulation and print top champions."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.data_loader import build_simulator  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="MonteCup World Cup simulator")
    parser.add_argument("--sims", type=int, default=2000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    sim = build_simulator(seed=args.seed)
    result = sim.simulate(n_sims=args.sims)
    names = {t.id: t.name for t in sim.teams.values()}

    rows = [
        {
            "rank": i + 1,
            "team": names[tid],
            "id": tid,
            "champion_pct": round(p * 100, 2),
        }
        for i, (tid, p) in enumerate(list(result.champion.items())[:15])
    ]

    if args.json:
        print(json.dumps({"n_sims": result.n_sims, "top": rows}, indent=2))
    else:
        print(f"MonteCup — {result.n_sims:,} Monte Carlo runs\n")
        print(f"{'#':<4}{'Team':<28}{'Win %':>8}")
        print("-" * 42)
        for r in rows:
            print(f"{r['rank']:<4}{r['team']:<28}{r['champion_pct']:>7.2f}%")


if __name__ == "__main__":
    main()
