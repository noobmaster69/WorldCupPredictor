import { Link } from 'react-router-dom'
import { useAppData } from '../context/AppData'
import './HomePage.css'

export function HomePage() {
  const { fifa, sim, loading, pending, sims, setSims, rerun } = useAppData()
  const favorite = sim?.champion[0]
  const finalMatch = fifa?.remaining.find((m) => m.stage === 'Final')
    ?? fifa?.bracket?.Final?.[0]

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-pitch" aria-hidden="true">
          <div className="home-lines" />
          <div className="home-glow" />
        </div>
        <p className="home-brand">MonteCup</p>
        <h1 className="home-title">World Cup 2026, menu by menu</h1>
        <p className="home-sub">
          Live FIFA scores, standings, and brackets — plus Monte Carlo odds
          conditioned on what has already been played.
        </p>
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
        </div>
      </section>

      <section className="home-snapshot">
        <article>
          <span>Model favorite</span>
          <strong>{favorite ? `${favorite.name} ${favorite.pct.toFixed(1)}%` : '—'}</strong>
        </article>
        <article>
          <span>Tournament progress</span>
          <strong>
            {fifa
              ? `${fifa.counts.finished}/${fifa.counts.total}`
              : loading
                ? '…'
                : '—'}
          </strong>
        </article>
        <article>
          <span>Next finalist clash</span>
          <strong>
            {finalMatch
              ? `${finalMatch.home.id ?? 'TBD'} vs ${finalMatch.away.id ?? 'TBD'}`
              : '—'}
          </strong>
        </article>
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
    copy: 'FIFA scores, remaining ties, and latest results.',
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
    copy: 'Knockout path from Round of 32 to the Final.',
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
