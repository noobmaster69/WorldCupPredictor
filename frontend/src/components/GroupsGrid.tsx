import type { ProbRow, Team } from '../api'
import './GroupsGrid.css'

type Props = {
  groups: Record<string, Team[]>
  qualify: ProbRow[]
}

export function GroupsGrid({ groups, qualify }: Props) {
  const qMap = Object.fromEntries(qualify.map((q) => [q.id, q.pct]))
  const letters = Object.keys(groups).sort()

  if (!letters.length) return null

  return (
    <section className="section">
      <p className="section-kicker">Group stage</p>
      <h2 className="section-title">Twelve groups, forty-eight nations</h2>
      <p className="section-copy">
        Knockout qualification rate from the Monte Carlo runs — top two plus the
        eight best third-place sides advance to the Round of 32.
      </p>

      <div className="groups-grid">
        {letters.map((letter) => (
          <article key={letter} className="group-block">
            <h3>Group {letter}</h3>
            <ul>
              {groups[letter].map((t) => (
                <li key={t.id}>
                  <span className="g-name">{t.name}</span>
                  <span className="g-pct">
                    {qMap[t.id] != null ? `${qMap[t.id].toFixed(0)}%` : '—'}
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}
