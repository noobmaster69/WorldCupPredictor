"""Elo rating utilities for national team strength."""

from __future__ import annotations


def expected_score(elo_a: float, elo_b: float) -> float:
    """Probability that A beats B under Elo (ignoring draws)."""
    return 1.0 / (1.0 + 10 ** ((elo_b - elo_a) / 400.0))


def elo_goal_expectation(
    elo_home: float,
    elo_away: float,
    base_goals: float = 1.35,
) -> tuple[float, float]:
    """
    Map Elo difference to expected goals for each side.
    Stronger teams score more; weaker concede more.
    """
    diff = (elo_home - elo_away) / 400.0
    # Logistic tilt around base scoring rate
    home_share = 1.0 / (1.0 + 10 ** (-diff))
    away_share = 1.0 - home_share
    total = base_goals * 2.0
    # Slight home/venue inflation already baked into adjusted Elo by caller
    return total * home_share, total * away_share
