"""Monte Carlo tournament simulator for FIFA World Cup 2026."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from itertools import combinations
from typing import Any

import numpy as np

from .elo import elo_goal_expectation
from .poisson import outcome_probabilities, sample_knockout_winner, sample_score, score_matrix


@dataclass
class TeamState:
    id: str
    name: str
    elo: float
    attack: float
    defense: float
    host_boost: float
    squad_attack: float = 1.0
    squad_defense: float = 1.0
    fifa_rank: int = 99


@dataclass
class Standing:
    team_id: str
    played: int = 0
    wins: int = 0
    draws: int = 0
    losses: int = 0
    gf: int = 0
    ga: int = 0
    points: int = 0
    yellows: int = 0

    @property
    def gd(self) -> int:
        return self.gf - self.ga


@dataclass
class SimResult:
    n_sims: int
    champion: dict[str, float]
    finalist: dict[str, float]
    semifinal: dict[str, float]
    quarterfinal: dict[str, float]
    round_of_16: dict[str, float]
    round_of_32: dict[str, float]
    group_qualify: dict[str, float]
    match_preview: dict[str, Any] = field(default_factory=dict)


def _rank_group(standings: list[Standing], fifa_ranks: dict[str, int]) -> list[Standing]:
    def key(s: Standing) -> tuple:
        return (
            s.points,
            s.gd,
            s.gf,
            -s.yellows,
            -fifa_ranks.get(s.team_id, 99),
        )

    return sorted(standings, key=key, reverse=True)


def _effective_elo(team: TeamState) -> float:
    """Additive host edge (~half a class) for USA / Mexico / Canada."""
    return team.elo + team.host_boost * 400.0


def _expected_goals(
    home: TeamState,
    away: TeamState,
    knockout: bool = False,
) -> tuple[float, float]:
    # Matches are treated as near-neutral; host nations already carry
    # a small additive Elo bump from co-hosting the tournament.
    elo_h = _effective_elo(home)
    elo_a = _effective_elo(away)
    base_h, base_a = elo_goal_expectation(elo_h, elo_a)

    att_h = home.attack * home.squad_attack
    def_h = max(home.defense / max(home.squad_defense, 0.5), 0.45)
    att_a = away.attack * away.squad_attack
    def_a = max(away.defense / max(away.squad_defense, 0.5), 0.45)

    # Attack/defense form: league-average ~1.3 goals contribution
    form_h = 1.30 * (att_h / def_a)
    form_a = 1.30 * (att_a / def_h)

    lam_h = 0.60 * base_h + 0.40 * form_h
    lam_a = 0.60 * base_a + 0.40 * form_a

    if knockout:
        lam_h *= 0.92
        lam_a *= 0.92

    return max(lam_h, 0.15), max(lam_a, 0.15)


class WorldCupSimulator:
    """Full-tournament Monte Carlo engine (Poisson scores + Elo/squad strength)."""

    def __init__(
        self,
        teams: dict[str, TeamState],
        groups: dict[str, list[str]],
        seed: int | None = None,
    ) -> None:
        self.teams = teams
        self.groups = groups
        self.rng = np.random.default_rng(seed)
        self.fifa_ranks = {t.id: t.fifa_rank for t in teams.values()}

    def match_probs(self, home_id: str, away_id: str) -> dict[str, Any]:
        home, away = self.teams[home_id], self.teams[away_id]
        lam_h, lam_a = _expected_goals(home, away)
        probs = outcome_probabilities(lam_h, lam_a)
        return {
            "home": home.name,
            "away": away.name,
            "home_id": home_id,
            "away_id": away_id,
            "lambda_home": round(lam_h, 3),
            "lambda_away": round(lam_a, 3),
            "prob_home": round(probs["home"], 4),
            "prob_draw": round(probs["draw"], 4),
            "prob_away": round(probs["away"], 4),
            "most_likely_scorelines": self._top_scorelines(lam_h, lam_a),
        }

    def _top_scorelines(
        self, lam_h: float, lam_a: float, n: int = 5
    ) -> list[dict[str, Any]]:
        mat = score_matrix(lam_h, lam_a, max_goals=5)
        flat: list[tuple[float, int, int]] = []
        for i in range(mat.shape[0]):
            for j in range(mat.shape[1]):
                flat.append((float(mat[i, j]), i, j))
        flat.sort(reverse=True)
        return [
            {"score": f"{i}-{j}", "prob": round(p, 4)} for p, i, j in flat[:n]
        ]

    def simulate(self, n_sims: int = 5000) -> SimResult:
        champ: dict[str, int] = defaultdict(int)
        finalist: dict[str, int] = defaultdict(int)
        semi: dict[str, int] = defaultdict(int)
        qf: dict[str, int] = defaultdict(int)
        r16: dict[str, int] = defaultdict(int)
        r32: dict[str, int] = defaultdict(int)
        qualify: dict[str, int] = defaultdict(int)

        for _ in range(n_sims):
            result = self._one_tournament()
            for tid in result["r32"]:
                r32[tid] += 1
                qualify[tid] += 1
            for tid in result["r16"]:
                r16[tid] += 1
            for tid in result["qf"]:
                qf[tid] += 1
            for tid in result["sf"]:
                semi[tid] += 1
            for tid in result["final"]:
                finalist[tid] += 1
            champ[result["champion"]] += 1

        def pct(counts: dict[str, int]) -> dict[str, float]:
            return {
                tid: round(c / n_sims, 5)
                for tid, c in sorted(counts.items(), key=lambda x: -x[1])
            }

        return SimResult(
            n_sims=n_sims,
            champion=pct(champ),
            finalist=pct(finalist),
            semifinal=pct(semi),
            quarterfinal=pct(qf),
            round_of_16=pct(r16),
            round_of_32=pct(r32),
            group_qualify=pct(qualify),
            match_preview=self.match_probs("ESP", "ARG"),
        )

    def simulate_from_live(
        self,
        bracket: dict[str, list[dict[str, Any]]],
        n_sims: int = 5000,
    ) -> SimResult:
        """
        Condition Monte Carlo on FIFA results already played.

        Finished knockout ties are locked; only scheduled/live knockout
        matches (e.g. Final / Bronze) are simulated repeatedly.
        """
        champ: dict[str, int] = defaultdict(int)
        finalist: dict[str, int] = defaultdict(int)
        semi: dict[str, int] = defaultdict(int)
        qf: dict[str, int] = defaultdict(int)
        r16: dict[str, int] = defaultdict(int)
        r32: dict[str, int] = defaultdict(int)
        qualify: dict[str, int] = defaultdict(int)

        def collect_teams(stage: str) -> list[str]:
            teams: list[str] = []
            for m in bracket.get(stage, []):
                for side in (m["home"], m["away"]):
                    tid = side.get("id")
                    if tid and tid not in teams and len(tid) <= 3:
                        teams.append(tid)
            return teams

        locked_r32 = collect_teams("Round of 32")
        locked_r16 = [
            m["winner"]
            for m in bracket.get("Round of 32", [])
            if m.get("winner")
        ]
        locked_qf = [
            m["winner"]
            for m in bracket.get("Round of 16", [])
            if m.get("winner")
        ]
        locked_sf = [
            m["winner"]
            for m in bracket.get("Quarter-final", [])
            if m.get("winner")
        ]

        final_match = next(
            (m for m in bracket.get("Final", []) if m),
            None,
        )
        bronze_match = next(
            (m for m in bracket.get("Bronze final", []) if m),
            None,
        )
        # Semi winners are the finalists when semis are finished
        locked_finalists = [
            m["winner"]
            for m in bracket.get("Semi-final", [])
            if m.get("winner")
        ]
        if final_match:
            for side in (final_match["home"], final_match["away"]):
                tid = side.get("id")
                if tid and len(tid) <= 3 and tid not in locked_finalists:
                    locked_finalists.append(tid)

        preview_home = (
            final_match["home"]["id"]
            if final_match and final_match["home"].get("id")
            else "ESP"
        )
        preview_away = (
            final_match["away"]["id"]
            if final_match and final_match["away"].get("id")
            else "ARG"
        )
        if preview_home not in self.teams or preview_away not in self.teams:
            preview_home, preview_away = "ESP", "ARG"

        for _ in range(n_sims):
            for tid in locked_r32:
                r32[tid] += 1
                qualify[tid] += 1
            for tid in locked_r16:
                r16[tid] += 1
            for tid in locked_qf:
                qf[tid] += 1
            for tid in locked_sf:
                semi[tid] += 1
            for tid in locked_finalists:
                finalist[tid] += 1

            if final_match and final_match.get("status") == "finished" and final_match.get("winner"):
                champion = final_match["winner"]
            elif (
                final_match
                and final_match["home"].get("id") in self.teams
                and final_match["away"].get("id") in self.teams
            ):
                champion = self._ko(
                    final_match["home"]["id"],
                    final_match["away"]["id"],
                )
            elif len(locked_finalists) >= 2:
                champion = self._ko(locked_finalists[0], locked_finalists[1])
            else:
                # Fall back to full sim if bracket incomplete
                result = self._one_tournament()
                champion = result["champion"]
                for tid in result["final"]:
                    finalist[tid] += 1

            # Bronze does not affect champion — still play for completeness
            if (
                bronze_match
                and bronze_match.get("status") != "finished"
                and bronze_match["home"].get("id") in self.teams
                and bronze_match["away"].get("id") in self.teams
            ):
                self._ko(bronze_match["home"]["id"], bronze_match["away"]["id"])

            champ[champion] += 1

        def pct(counts: dict[str, int]) -> dict[str, float]:
            return {
                tid: round(c / n_sims, 5)
                for tid, c in sorted(counts.items(), key=lambda x: -x[1])
            }

        return SimResult(
            n_sims=n_sims,
            champion=pct(champ),
            finalist=pct(finalist),
            semifinal=pct(semi),
            quarterfinal=pct(qf),
            round_of_16=pct(r16),
            round_of_32=pct(r32),
            group_qualify=pct(qualify),
            match_preview=self.match_probs(preview_home, preview_away),
        )

    def _play_group(self, team_ids: list[str]) -> list[Standing]:
        table = {tid: Standing(team_id=tid) for tid in team_ids}
        for a, b in combinations(team_ids, 2):
            ta, tb = self.teams[a], self.teams[b]
            lam_a, lam_b = _expected_goals(ta, tb)
            ga, gb = sample_score(lam_a, lam_b, self.rng)
            self._apply_result(table[a], table[b], ga, gb)
        return _rank_group(list(table.values()), self.fifa_ranks)

    @staticmethod
    def _apply_result(home: Standing, away: Standing, gh: int, ga: int) -> None:
        home.played += 1
        away.played += 1
        home.gf += gh
        home.ga += ga
        away.gf += ga
        away.ga += gh
        if gh > ga:
            home.wins += 1
            away.losses += 1
            home.points += 3
        elif gh < ga:
            away.wins += 1
            home.losses += 1
            away.points += 3
        else:
            home.draws += 1
            away.draws += 1
            home.points += 1
            away.points += 1

    def _one_tournament(self) -> dict[str, Any]:
        group_winners: dict[str, str] = {}
        runners_up: dict[str, str] = {}
        thirds: list[tuple[str, Standing]] = []

        for gname, tids in self.groups.items():
            ranked = self._play_group(tids)
            group_winners[gname] = ranked[0].team_id
            runners_up[gname] = ranked[1].team_id
            thirds.append((gname, ranked[2]))

        thirds_sorted = sorted(
            thirds,
            key=lambda x: (
                x[1].points,
                x[1].gd,
                x[1].gf,
                -self.fifa_ranks.get(x[1].team_id, 99),
            ),
            reverse=True,
        )
        best_thirds = [t.team_id for _, t in thirds_sorted[:8]]

        field = (
            list(group_winners.values())
            + list(runners_up.values())
            + best_thirds
        )
        # Seed by Elo so champion odds reflect strength rather than an
        # accidental death-bracket from a fixed group→slot map.
        field.sort(key=lambda tid: self.teams[tid].elo, reverse=True)
        r32_pairs = [(field[i], field[31 - i]) for i in range(16)]

        r32_teams = [t for pair in r32_pairs for t in pair]
        r16_teams = [self._ko(a, b) for a, b in r32_pairs]

        # Standard seeded continuation: winners keep bracket order
        r16_pairs = [(r16_teams[i], r16_teams[15 - i]) for i in range(8)]
        qf_teams = [self._ko(a, b) for a, b in r16_pairs]

        qf_pairs = [(qf_teams[i], qf_teams[7 - i]) for i in range(4)]
        sf_teams = [self._ko(a, b) for a, b in qf_pairs]

        sf_pairs = [(sf_teams[0], sf_teams[3]), (sf_teams[1], sf_teams[2])]
        finalists = [self._ko(a, b) for a, b in sf_pairs]
        champion = self._ko(finalists[0], finalists[1])

        return {
            "r32": r32_teams,
            "r16": r16_teams,
            "qf": qf_teams,
            "sf": finalists,
            "final": finalists,
            "champion": champion,
        }

    def _ko(self, a: str, b: str) -> str:
        ta, tb = self.teams[a], self.teams[b]
        lam_a, lam_b = _expected_goals(ta, tb, knockout=True)
        winner, _, _ = sample_knockout_winner(lam_a, lam_b, self.rng)
        return a if winner == "home" else b
