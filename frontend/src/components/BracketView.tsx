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

const STAGE_SHORT: Record<(typeof STAGES)[number], string> = {
  'Round of 32': 'R32',
  'Round of 16': 'R16',
  'Quarter-final': 'QF',
  'Semi-final': 'SF',
  'Bronze final': '3rd',
  Final: 'Final',
}

function score(m: FifaMatch) {
  if (m.home.score == null || m.away.score == null) return null
  let s = `${m.home.score}–${m.away.score}`
  if (m.home.penalty_score != null && m.away.penalty_score != null) {
    s += ` · P${m.home.penalty_score}–${m.away.penalty_score}`
  }
  return s
}

function flagUrl(picture: string | undefined, id: string | null) {
  if (picture) return picture.replace('{format}', 'sq').replace('{size}', '2')
  if (id) return `https://api.fifa.com/api/v3/picture/flags-sq-2/${id}`
  return null
}

function MatchTile({ m, champion }: { m: FifaMatch; champion?: boolean }) {
  const line = score(m)
  const homeWon = m.winner === m.home.id
  const awayWon = m.winner === m.away.id
  const homeFlag = flagUrl(m.home.picture, m.home.id)
  const awayFlag = flagUrl(m.away.picture, m.away.id)

  return (
    <li
      className={[
        'b-match',
        m.status,
        champion ? 'is-final' : '',
        m.winner ? 'is-decided' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {champion && m.winner && (
        <div className="b-champ-banner">
          <span>Champion</span>
          <strong>{m.winner === m.home.id ? m.home.name : m.away.name}</strong>
        </div>
      )}
      <div className={`b-side ${homeWon ? 'won' : awayWon ? 'lost' : ''}`}>
        <span className="b-team">
          {homeFlag ? (
            <img src={homeFlag} alt="" width={18} height={18} loading="lazy" />
          ) : (
            <span className="b-flag-fallback" />
          )}
          {m.home.id || m.home.name || 'TBD'}
        </span>
        <em>{m.home.score ?? '·'}</em>
      </div>
      <div className={`b-side ${awayWon ? 'won' : homeWon ? 'lost' : ''}`}>
        <span className="b-team">
          {awayFlag ? (
            <img src={awayFlag} alt="" width={18} height={18} loading="lazy" />
          ) : (
            <span className="b-flag-fallback" />
          )}
          {m.away.id || m.away.name || 'TBD'}
        </span>
        <em>{m.away.score ?? '·'}</em>
      </div>
      <div className="b-meta">
        <span className="b-score">
          {m.status === 'scheduled' ? 'Upcoming' : line ?? m.status}
        </span>
        {m.venue && <span className="b-venue">{m.venue}</span>}
      </div>
    </li>
  )
}

export function BracketView({ data, embedded }: Props) {
  if (!data) return <p className="section-copy">Waiting for FIFA bracket…</p>

  const complete = data.counts.remaining === 0 && data.counts.finished > 0
  const finalMatch = data.bracket.Final?.[0]
  const championName =
    finalMatch?.winner === finalMatch?.home.id
      ? finalMatch?.home.name
      : finalMatch?.winner === finalMatch?.away.id
        ? finalMatch?.away.name
        : null

  return (
    <section className={`bracket-view ${embedded ? '' : 'section'}`}>
      {!embedded && (
        <>
          <p className="section-kicker">Knockout bracket</p>
          <h2 className="section-title">
            {complete && championName
              ? `${championName} take the trophy`
              : 'Path to the trophy'}
          </h2>
          <p className="section-copy">
            {complete
              ? 'Official FIFA knockout tree — every tie from Round of 32 through the Final is locked in.'
              : 'Official FIFA bracket — finished ties locked, remaining ties drive the live Monte Carlo odds.'}
          </p>
        </>
      )}

      <div className="bracket-rail" role="list">
        {STAGES.map((stage) => {
          const matches = data.bracket[stage] || []
          if (!matches.length) return null
          return (
            <div key={stage} className={`bracket-stage stage-${STAGE_SHORT[stage].toLowerCase()}`} role="listitem">
              <header className="bracket-stage-head">
                <h3>{stage}</h3>
                <span>{STAGE_SHORT[stage]}</span>
              </header>
              <ul>
                {matches.map((m) => (
                  <MatchTile
                    key={m.id}
                    m={m}
                    champion={stage === 'Final' && m.status === 'finished'}
                  />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
