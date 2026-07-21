import type { FifaTournament } from '../api'
import './StandingsView.css'

type Props = {
  data: FifaTournament | null
  embedded?: boolean
}

export function StandingsView({ data, embedded }: Props) {
  if (!data) return <p className="section-copy">Waiting for FIFA standings…</p>
  const groups = Object.keys(data.standings).sort()

  return (
    <section className={`standings-view ${embedded ? '' : 'section'}`}>
      {!embedded && (
        <>
          <p className="section-kicker">Group standings</p>
          <h2 className="section-title">Final tables from FIFA results</h2>
          <p className="section-copy">
            Recomputed from official First Stage scorelines (points, goal difference, goals scored).
          </p>
        </>
      )}

      <div className="standings-grid">
        {groups.map((g) => (
          <article key={g}>
            <h3>Group {g}</h3>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Team</th>
                  <th>P</th>
                  <th>GD</th>
                  <th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {data.standings[g].map((r) => (
                  <tr key={r.id} className={r.rank <= 2 ? 'qualify' : r.rank === 3 ? 'maybe' : ''}>
                    <td>{r.rank}</td>
                    <td>{r.name}</td>
                    <td>{r.played}</td>
                    <td>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                    <td>{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ))}
      </div>
    </section>
  )
}
