import type { Team } from '../api'
import './TeamSpotlight.css'

type Props = {
  teams: Team[]
}

export function TeamSpotlight({ teams }: Props) {
  if (!teams.length) return null

  return (
    <section className="section">
      <p className="section-kicker">Squad signal</p>
      <h2 className="section-title">Player stats that move the model</h2>
      <p className="section-copy">
        Top Elo sides and the key players whose ratings and per-90 numbers feed
        squad attack/defense multipliers.
      </p>

      <div className="spotlight-grid">
        {teams.map((t, i) => (
          <article
            key={t.id}
            className="spot-card"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <header>
              <h3>{t.name}</h3>
              <span>Elo {t.elo}</span>
            </header>
            <p className="spot-mods">
              Attack ×{t.squad_attack.toFixed(2)} · Defense ×{t.squad_defense.toFixed(2)}
            </p>
            <ul>
              {t.key_players.slice(0, 3).map((p) => (
                <li key={p.name}>
                  <span>{p.name}</span>
                  <em>{p.rating}</em>
                </li>
              ))}
              {!t.key_players.length && <li className="empty">Squad data pending</li>}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}
