"""Poisson match model for football scorelines."""

from __future__ import annotations

import math
from typing import Literal

import numpy as np

Outcome = Literal["home", "draw", "away"]


def _poisson_pmf(k: int, lam: float) -> float:
    if lam <= 0:
        return 1.0 if k == 0 else 0.0
    return math.exp(-lam) * (lam**k) / math.factorial(k)


def score_matrix(
    lambda_home: float,
    lambda_away: float,
    max_goals: int = 8,
) -> np.ndarray:
    """Joint probability matrix P(home_goals=i, away_goals=j)."""
    home = np.array([_poisson_pmf(i, lambda_home) for i in range(max_goals + 1)])
    away = np.array([_poisson_pmf(j, lambda_away) for j in range(max_goals + 1)])
    return np.outer(home, away)


def outcome_probabilities(
    lambda_home: float,
    lambda_away: float,
    max_goals: int = 8,
) -> dict[Outcome, float]:
    mat = score_matrix(lambda_home, lambda_away, max_goals)
    home_win = float(np.tril(mat, -1).sum())
    away_win = float(np.triu(mat, 1).sum())
    draw = float(np.trace(mat))
    total = home_win + draw + away_win
    if total <= 0:
        return {"home": 1 / 3, "draw": 1 / 3, "away": 1 / 3}
    return {
        "home": home_win / total,
        "draw": draw / total,
        "away": away_win / total,
    }


def sample_score(
    lambda_home: float,
    lambda_away: float,
    rng: np.random.Generator,
) -> tuple[int, int]:
    """Draw a single match score from independent Poisson goal models."""
    return int(rng.poisson(max(lambda_home, 0.05))), int(
        rng.poisson(max(lambda_away, 0.05))
    )


def sample_knockout_winner(
    lambda_a: float,
    lambda_b: float,
    rng: np.random.Generator,
) -> tuple[str, int, int]:
    """
    Simulate a knockout match. Draws go to a simplified penalty model
    weighted by team strength (expected goals as proxy).
    Returns (winner_side, goals_a, goals_b) where winner_side is 'home'/'away'.
    """
    ga, gb = sample_score(lambda_a, lambda_b, rng)
    if ga != gb:
        return ("home" if ga > gb else "away"), ga, gb
    # Extra time: dampened rates
    ea, eb = sample_score(lambda_a * 0.35, lambda_b * 0.35, rng)
    ga += ea
    gb += eb
    if ga != gb:
        return ("home" if ga > gb else "away"), ga, gb
    # Penalties: logistic on attack edge
    p_home = lambda_a / (lambda_a + lambda_b + 1e-9)
    winner = "home" if rng.random() < p_home else "away"
    return winner, ga, gb
