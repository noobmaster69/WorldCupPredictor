import { Link } from 'react-router-dom'
import { useAppData } from '../context/AppData'
import { UPCOMING_COMPETITIONS } from '../data/upcomingCompetitions'
import './HomePage.css'

export function HomePage() {
  const { fifa, sim, loading, pending, sims, setSims, rerun } = useAppData()
  const favorite = sim?.champion[0]
  const complete =
    !!fifa && fifa.counts.remaining === 0 && fifa.counts.finished >= fifa.counts.total
  const finalMatch = fifa?.bracket?.Final?.[0]
  const bronzeMatch = fifa?.bracket?.['Bronze final']?.[0]
  const semis = fifa?.bracket?.['Semi-final'] ?? []

  const champion =
    finalMatch?.winner === finalMatch?.home.id
      ? finalMatch?.home
      : finalMatch?.winner === finalMatch?.away.id
        ? finalMatch?.away
        : null
  const runnerUp =
    finalMatch && champion
      ? champion.id === finalMatch.home.id
        ? finalMatch.away
        : finalMatch.home
      : null

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-pitch" aria-hidden="true">
          <div className="home-lines" />
          <div className="home-glow" />
        </div>
        <p className="home-brand">MonteCup</p>
        {complete && champion ? (
          <>
            <h1 className="home-title">World Cup 2026 is over — {champion.name} are champions</h1>
            <p className="home-sub">
              {champion.name} edged {runnerUp?.name ?? 'the final'}{' '}
              {finalMatch?.home.score}–{finalMatch?.away.score} in New York/New Jersey.
              Relive the knockout path, locked Monte Carlo odds, and what’s next across
              other divisions.
            </p>
          </>
        ) : (
          <>
            <h1 className="home-title">World Cup 2026, menu by menu</h1>
            <p className="home-sub">
              Live FIFA scores, standings, and brackets — plus Monte Carlo odds
              conditioned on what has already been played.
            </p>
          </>
        )}
        <div className="home-cta">
          <label className="sim-label">
            Runs
            <select
              value={sims}
              onChange={(e) => setSims(Number(e.target.value))}
              disabled={pending || loading}
            >
              <option value={1000}>1,000</option>
              <option value={3000}>3,000</option>
              <option value={5000}>5,000</option>
              <option value={10000}>10,000</option>
            </select>
          </label>
          <button
            className="cta-primary"
            type="button"
            onClick={rerun}
            disabled={pending || loading}
          >
            {loading ? 'Warming up…' : pending ? 'Simulating…' : 'Run Monte Carlo'}
          </button>
          {complete && (
            <Link to="/bracket" className="cta-ghost">
              View final bracket
            </Link>
          )}
        </div>
      </section>

      <section className="home-snapshot">
        <article>
          <span>{complete ? 'Champion' : 'Model favorite'}</span>
          <strong>
            {complete && champion
              ? champion.name
              : favorite
                ? `${favorite.name} ${favorite.pct.toFixed(1)}%`
                : '—'}
          </strong>
        </article>
        <article>
          <span>{complete ? 'Final' : 'Tournament progress'}</span>
          <strong>
            {complete && finalMatch
              ? `${finalMatch.home.id} ${finalMatch.home.score}–${finalMatch.away.score} ${finalMatch.away.id}`
              : fifa
                ? `${fifa.counts.finished}/${fifa.counts.total}`
                : loading
                  ? '…'
                  : '—'}
          </strong>
        </article>
        <article>
          <span>{complete ? 'Third place' : 'Next finalist clash'}</span>
          <strong>
            {complete && bronzeMatch
              ? `${bronzeMatch.winner === bronzeMatch.home.id ? bronzeMatch.home.name : bronzeMatch.away.name}`
              : fifa?.remaining.find((m) => m.stage === 'Final')
                ? `${fifa.remaining.find((m) => m.stage === 'Final')!.home.id ?? 'TBD'} vs ${fifa.remaining.find((m) => m.stage === 'Final')!.away.id ?? 'TBD'}`
                : fifa?.bracket?.Final?.[0]
                  ? `${fifa.bracket.Final[0].home.id ?? 'TBD'} vs ${fifa.bracket.Final[0].away.id ?? 'TBD'}`
                  : '—'}
          </strong>
        </article>
      </section>

      {complete && champion && (
        <section className="home-summary section">
          <p className="section-kicker">Tournament summary</p>
          <h2 className="section-title">How the 2026 World Cup finished</h2>
          <p className="section-copy">
            After 104 matches across Canada, Mexico, and the United States, Spain lifted
            a second World Cup — denying Argentina a repeat title in a tight Final.
          </p>
          <div className="summary-grid">
            <article className="summary-card">
              <h3>Final · Jul 19</h3>
              <p className="summary-score">
                {finalMatch?.home.name} {finalMatch?.home.score}–{finalMatch?.away.score}{' '}
                {finalMatch?.away.name}
              </p>
              <p>New York/New Jersey Stadium · attendance 80,663</p>
            </article>
            <article className="summary-card">
              <h3>Bronze · Jul 18</h3>
              <p className="summary-score">
                {bronzeMatch?.home.name} {bronzeMatch?.home.score}–{bronzeMatch?.away.score}{' '}
                {bronzeMatch?.away.name}
              </p>
              <p>
                England take third after a seven-goal thriller in Miami.
              </p>
            </article>
            <article className="summary-card">
              <h3>Semi-finals</h3>
              <ul>
                {semis.map((m) => (
                  <li key={m.id}>
                    {m.home.name} {m.home.score}–{m.away.score} {m.away.name}
                  </li>
                ))}
              </ul>
            </article>
            <article className="summary-card">
              <h3>Model check</h3>
              <p className="summary-score">
                {favorite ? `${favorite.name} @ ${favorite.pct.toFixed(0)}%` : '—'}
              </p>
              <p>
                Live-conditioned Monte Carlo locked onto the champion once the Final
                whistle blew.
              </p>
            </article>
          </div>
        </section>
      )}

      <section className="home-calendar section">
        <p className="section-kicker">Looking ahead</p>
        <h2 className="section-title">Schedule across other divisions</h2>
        <p className="section-copy">
          The men’s World Cup is done — here’s the next wave of club, continental,
          women’s, and youth football to watch.
        </p>
        <div className="calendar-list">
          {UPCOMING_COMPETITIONS.map((c) => (
            <article key={c.id} className="calendar-item">
              <div className="calendar-when">
                <span className="calendar-month">{c.when}</span>
                <span className="calendar-div">{c.division}</span>
              </div>
              <div className="calendar-body">
                <h3>{c.name}</h3>
                <p>{c.detail}</p>
              </div>
              <span className="calendar-tag">{c.tag}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="home-menus">
        <p className="section-kicker">Menus</p>
        <h2 className="section-title">Pick a function</h2>
        <div className="menu-grid">
          {MENUS.map((m) => (
            <Link key={m.to} to={m.to} className="menu-card">
              <span className="menu-idx">{m.idx}</span>
              <h3>{m.title}</h3>
              <p>{m.copy}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

const MENUS = [
  {
    idx: '01',
    to: '/live',
    title: 'Live',
    copy: 'Final scorelines and the last results from WC 2026.',
  },
  {
    idx: '02',
    to: '/predict',
    title: 'Predict',
    copy: 'Champion odds from live-conditioned Monte Carlo runs.',
  },
  {
    idx: '03',
    to: '/bracket',
    title: 'Bracket',
    copy: 'Knockout path from Round of 32 to Spain’s Final win.',
  },
  {
    idx: '04',
    to: '/standings',
    title: 'Tables',
    copy: 'Group standings rebuilt from official scorelines.',
  },
  {
    idx: '05',
    to: '/match',
    title: 'Match Lab',
    copy: 'Poisson head-to-head odds for any two nations.',
  },
  {
    idx: '06',
    to: '/teams',
    title: 'Squads',
    copy: 'Elo, squad modifiers, and key player ratings.',
  },
]
