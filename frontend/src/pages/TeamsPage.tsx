import { useMemo, useState } from 'react'
import { useAppData } from '../context/AppData'
import { PageHeader } from '../components/PageHeader'
import './TeamsPage.css'

export function TeamsPage() {
  const { teams } = useAppData()
  const [q, setQ] = useState('')
  const [conf, setConf] = useState('ALL')

  const confederations = useMemo(
    () => ['ALL', ...Array.from(new Set(teams.map((t) => t.confederation))).sort()],
    [teams],
  )

  const filtered = teams.filter((t) => {
    const hay = `${t.name} ${t.id}`.toLowerCase()
    const okQ = !q || hay.includes(q.toLowerCase())
    const okC = conf === 'ALL' || t.confederation === conf
    return okQ && okC
  })

  return (
    <div>
      <PageHeader
        kicker="Menu · Squads"
        title="Team directory"
        copy="Elo ratings, squad multipliers from key players, and star ratings that feed the model."
        actions={
          <>
            <label className="sim-label">
              Search
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Spain, ARG…"
              />
            </label>
            <label className="sim-label">
              Confed
              <select value={conf} onChange={(e) => setConf(e.target.value)}>
                {confederations.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </>
        }
      />

      <div className="teams-grid">
        {filtered.map((t) => (
          <article key={t.id} className="team-card">
            <header>
              <div>
                <h3>{t.name}</h3>
                <span className="team-meta">
                  {t.id} · {t.confederation}
                  {t.group ? ` · Group ${t.group}` : ''}
                </span>
              </div>
              <strong>Elo {t.elo}</strong>
            </header>
            <p className="team-mods">
              Attack ×{t.squad_attack.toFixed(2)} · Defense ×{t.squad_defense.toFixed(2)} · FIFA #
              {t.fifa_rank}
            </p>
            <ul>
              {t.key_players.slice(0, 4).map((p) => (
                <li key={p.name}>
                  <span>
                    {p.name} <em>{p.position}</em>
                  </span>
                  <strong>{p.rating}</strong>
                </li>
              ))}
              {!t.key_players.length && <li className="empty">No spotlight players listed</li>}
            </ul>
          </article>
        ))}
      </div>
    </div>
  )
}
