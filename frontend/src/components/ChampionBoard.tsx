import type { SimResult } from '../api'
import './ChampionBoard.css'

type Props = {
  sim: SimResult
  pending: boolean
  embedded?: boolean
}

export function ChampionBoard({ sim, pending, embedded }: Props) {
  const top = sim.champion.slice(0, 12)
  const max = top[0]?.pct ?? 1

  return (
    <section className={`champion-board ${pending ? 'is-pending' : ''} ${embedded ? '' : 'section'}`}>
      {!embedded && (
        <>
          <p className="section-kicker">Tournament odds</p>
          <h2 className="section-title">Champion probability</h2>
          <p className="section-copy">
            Share of {sim.n_sims.toLocaleString()} simulations — finished FIFA ties locked,
            remaining knockout matches replayed.
          </p>
        </>
      )}
      {embedded && (
        <p className="section-copy">
          Based on {sim.n_sims.toLocaleString()} Monte Carlo runs with live FIFA results locked in.
        </p>
      )}

      <ol className="champ-list">
        {top.map((row, i) => (
          <li key={row.id} className="champ-row" style={{ animationDelay: `${i * 45}ms` }}>
            <span className="champ-rank">{String(i + 1).padStart(2, '0')}</span>
            <div className="champ-meta">
              <span className="champ-name">{row.name}</span>
              <span className="champ-id">{row.id}</span>
            </div>
            <div className="champ-bar-wrap">
              <div
                className="champ-bar"
                style={{ width: `${(row.pct / max) * 100}%` }}
              />
            </div>
            <span className="champ-pct">{row.pct.toFixed(1)}%</span>
          </li>
        ))}
      </ol>

      <div className="stage-grid">
        <StageColumn title="Final" rows={sim.finalist.slice(0, 6)} />
        <StageColumn title="Semi" rows={sim.semifinal.slice(0, 6)} />
        <StageColumn title="Quarter" rows={sim.quarterfinal.slice(0, 6)} />
      </div>
    </section>
  )
}

function StageColumn({
  title,
  rows,
}: {
  title: string
  rows: { id: string; name: string; pct: number }[]
}) {
  return (
    <div className="stage-col">
      <h3>{title}</h3>
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            <span>{r.name}</span>
            <strong>{r.pct.toFixed(1)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
