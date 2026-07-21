import './Hero.css'

type Props = {
  loading: boolean
  pending: boolean
  sims: number
  setSims: (n: number) => void
  onSimulate: () => void
}

export function Hero({ loading, pending, sims, setSims, onSimulate }: Props) {
  return (
    <header className="hero">
      <div className="hero-pitch" aria-hidden="true">
        <div className="hero-lines" />
        <div className="hero-glow" />
      </div>

      <nav className="hero-nav">
        <span className="brand-mark">MonteCup</span>
        <span className="nav-meta">WC 2026 · USA · MEX · CAN</span>
      </nav>

      <div className="hero-body">
        <p className="hero-brand">MonteCup</p>
        <h1 className="hero-title">Who lifts the trophy in 2026?</h1>
        <p className="hero-sub">
          Live FIFA scores and brackets, then thousands of Monte Carlo runs —
          Elo strength, Poisson scorelines, and squad stats — on whatever is still left to play.
        </p>

        <div className="hero-cta">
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
            onClick={onSimulate}
            disabled={pending || loading}
          >
            {loading ? 'Warming up…' : pending ? 'Simulating…' : 'Run Monte Carlo'}
          </button>
        </div>
      </div>
    </header>
  )
}
