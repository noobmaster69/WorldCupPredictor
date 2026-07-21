import { useState } from 'react'
import type { MatchPreview, Team } from '../api'
import './MatchLab.css'

type Props = {
  teams: Team[]
  match: MatchPreview | null
  onPredict: (home: string, away: string) => Promise<void>
  embedded?: boolean
}

export function MatchLab({ teams, match, onPredict, embedded }: Props) {
  const [home, setHome] = useState('ESP')
  const [away, setAway] = useState('ARG')
  const [busy, setBusy] = useState(false)

  async function run() {
    if (home === away) return
    setBusy(true)
    try {
      await onPredict(home, away)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={`match-lab ${embedded ? '' : 'section'}`}>
      {!embedded && (
        <>
          <p className="section-kicker">Match laboratory</p>
          <h2 className="section-title">Poisson scoreline engine</h2>
          <p className="section-copy">
            Expected goals from Elo + attack/defense + key-player modifiers. Outcomes
            and likely scorelines come from a bivariate Poisson model.
          </p>
        </>
      )}

      <div className="match-controls">
        <select value={home} onChange={(e) => setHome(e.target.value)}>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <span className="vs">vs</span>
        <select value={away} onChange={(e) => setAway(e.target.value)}>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <button onClick={run} disabled={busy || home === away}>
          {busy ? 'Calculating…' : 'Predict'}
        </button>
      </div>

      {match && (
        <div className="match-result">
          <div className="matchup">
            <div>
              <span className="side-label">Home</span>
              <strong>{match.home}</strong>
              <em>λ = {match.lambda_home}</em>
            </div>
            <div className="score-probs">
              <Prob label="Win" value={match.prob_home} accent="neon" />
              <Prob label="Draw" value={match.prob_draw} accent="gold" />
              <Prob label="Win" value={match.prob_away} accent="neon" />
            </div>
            <div className="away-side">
              <span className="side-label">Away</span>
              <strong>{match.away}</strong>
              <em>λ = {match.lambda_away}</em>
            </div>
          </div>

          <div className="scorelines">
            <h3>Most likely scores</h3>
            <ul>
              {match.most_likely_scorelines.map((s) => (
                <li key={s.score}>
                  <span>{s.score}</span>
                  <span>{(s.prob * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}

function Prob({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent: 'neon' | 'gold'
}) {
  return (
    <div className={`prob ${accent}`}>
      <span>{label}</span>
      <strong>{(value * 100).toFixed(1)}%</strong>
      <div className="prob-track">
        <div style={{ width: `${value * 100}%` }} />
      </div>
    </div>
  )
}
