import type { FifaMatch, FifaTournament } from '../api'
import './LiveScores.css'

type Props = {
  data: FifaTournament | null
  onRefresh: () => void
  refreshing: boolean
  embedded?: boolean
}

function scoreLine(m: FifaMatch) {
  const hs = m.home.score
  const as = m.away.score
  if (hs == null || as == null) return 'vs'
  let s = `${hs}–${as}`
  if (m.home.penalty_score != null && m.away.penalty_score != null) {
    s += ` (${m.home.penalty_score}–${m.away.penalty_score} pens)`
  }
  return s
}

function formatWhen(iso: string | null | undefined) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function LiveScores({ data, onRefresh, refreshing, embedded }: Props) {
  if (!data) {
    return <p className="section-copy">Waiting for FIFA feed…</p>
  }

  const spotlight = [
    ...data.live,
    ...data.remaining.filter((m) => !data.live.some((l) => l.id === m.id)),
  ]
  const recent = [...data.matches]
    .filter((m) => m.status === 'finished')
    .slice(-10)
    .reverse()

  return (
    <section className={`live-scores ${embedded ? 'is-embedded' : 'section'}`}>
      {!embedded && (
        <div className="live-head">
          <div>
            <p className="section-kicker">FIFA live feed</p>
            <h2 className="section-title">Scores & remaining ties</h2>
            <p className="section-copy">
              Pulled from api.fifa.com · {data.counts.finished}/{data.counts.total} complete ·
              updated {formatWhen(data.fetched_at)}
            </p>
          </div>
          <button className="refresh-btn" onClick={onRefresh} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh FIFA'}
          </button>
        </div>
      )}

      {embedded && (
        <p className="live-meta">
          api.fifa.com · {data.counts.finished}/{data.counts.total} complete ·{' '}
          {formatWhen(data.fetched_at)}
        </p>
      )}

      <div className="live-panels">
        <div>
          <h3>Up next</h3>
          {spotlight.length === 0 ? (
            <p className="empty">
              Tournament complete — Spain are World Cup 2026 champions. See Home for a
              full summary and the schedule of upcoming competitions in other divisions.
            </p>
          ) : (
            <ul className="match-list">
              {spotlight.map((m) => (
                <li key={m.id} className={m.status === 'live' ? 'is-live' : ''}>
                  <span className="stage">{m.stage}</span>
                  <div className="sides">
                    <span>{m.home.name || m.home.id}</span>
                    <strong>{scoreLine(m)}</strong>
                    <span>{m.away.name || m.away.id}</span>
                  </div>
                  <span className="meta">
                    {m.status === 'live' ? m.match_time || 'LIVE' : formatWhen(m.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3>Latest results</h3>
          <ul className="match-list">
            {recent.map((m) => (
              <li key={m.id}>
                <span className="stage">{m.stage}</span>
                <div className="sides">
                  <span className={m.winner === m.home.id ? 'won' : ''}>
                    {m.home.name || m.home.id}
                  </span>
                  <strong>{scoreLine(m)}</strong>
                  <span className={m.winner === m.away.id ? 'won' : ''}>
                    {m.away.name || m.away.id}
                  </span>
                </div>
                <span className="meta">{formatWhen(m.date)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
