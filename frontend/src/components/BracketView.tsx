import type { FifaMatch, FifaTournament } from '../api'
import './BracketView.css'

type Props = {
  data: FifaTournament | null
  embedded?: boolean
}

const STAGES = [
  'Round of 32',
  'Round of 16',
  'Quarter-final',
  'Semi-final',
  'Bronze final',
  'Final',
] as const

function score(m: FifaMatch) {
  if (m.home.score == null || m.away.score == null) return '—'
  let s = `${m.home.score}–${m.away.score}`
  if (m.home.penalty_score != null && m.away.penalty_score != null) {
    s += ` P${m.home.penalty_score}–${m.away.penalty_score}`
  }
  return s
}

export function BracketView({ data, embedded }: Props) {
  if (!data) return <p className="section-copy">Waiting for FIFA bracket…</p>

  return (
    <section className={`bracket-view ${embedded ? '' : 'section'}`}>
      {!embedded && (
        <>
          <p className="section-kicker">Knockout bracket</p>
          <h2 className="section-title">Path to the trophy</h2>
          <p className="section-copy">
            Official FIFA bracket — finished ties locked, remaining ties drive the live Monte Carlo odds.
          </p>
        </>
      )}

      <div className="bracket-stages">
        {STAGES.map((stage) => {
          const matches = data.bracket[stage] || []
          if (!matches.length) return null
          return (
            <div key={stage} className="bracket-stage">
              <h3>{stage}</h3>
              <ul>
                {matches.map((m) => (
                  <li key={m.id} className={m.status}>
                    <div className="b-side">
                      <span className={m.winner === m.home.id ? 'won' : ''}>
                        {m.home.id || m.home.name || 'TBD'}
                      </span>
                      <em>{m.home.score ?? ''}</em>
                    </div>
                    <div className="b-side">
                      <span className={m.winner === m.away.id ? 'won' : ''}>
                        {m.away.id || m.away.name || 'TBD'}
                      </span>
                      <em>{m.away.score ?? ''}</em>
                    </div>
                    <span className="b-score">{m.status === 'scheduled' ? 'Upcoming' : score(m)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
