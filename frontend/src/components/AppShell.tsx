import { NavLink, Outlet } from 'react-router-dom'
import { useAppData } from '../context/AppData'
import './AppShell.css'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/live', label: 'Live' },
  { to: '/predict', label: 'Predict' },
  { to: '/bracket', label: 'Bracket' },
  { to: '/standings', label: 'Tables' },
  { to: '/match', label: 'Match Lab' },
  { to: '/teams', label: 'Squads' },
] as const

export function AppShell() {
  const { error, clearError, fifa, loading } = useAppData()
  const remaining = fifa?.counts.remaining ?? null
  const complete =
    !!fifa && fifa.counts.remaining === 0 && fifa.counts.finished >= fifa.counts.total
  const championId = fifa?.bracket?.Final?.[0]?.winner ?? null

  return (
    <div className="shell">
      <header className="shell-top">
        <div className="shell-brand-row">
          <NavLink to="/" className="shell-brand">
            MonteCup
          </NavLink>
          <div className="shell-status">
            {loading ? (
              <span className="chip">Loading…</span>
            ) : fifa ? (
              <>
                <span className="chip neon">{complete ? 'Complete' : 'FIFA live'}</span>
                <span className="chip">
                  {fifa.counts.finished}/{fifa.counts.total} done
                </span>
                {complete && championId ? (
                  <span className="chip gold">{championId} champs</span>
                ) : remaining != null && remaining > 0 ? (
                  <span className="chip gold">{remaining} left</span>
                ) : null}
              </>
            ) : (
              <span className="chip">Offline model</span>
            )}
          </div>
        </div>

        <nav className="shell-nav" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={'end' in item ? item.end : false}
              className={({ isActive }) =>
                isActive ? 'shell-link is-active' : 'shell-link'
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="shell-main">
        {error && (
          <div className="shell-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={clearError}>
              Dismiss
            </button>
          </div>
        )}
        <Outlet />
      </main>

      <footer className="shell-footer">
        <p>MonteCup · FIFA API · Elo × Poisson × Monte Carlo · WC 2026 complete</p>
        <p className="muted">
          Scores from api.fifa.com. Predictions are estimates, not official odds.
        </p>
      </footer>

      <nav className="shell-bottom" aria-label="Mobile">
        {[
          { to: '/', label: 'Home', end: true },
          { to: '/live', label: 'Live' },
          { to: '/predict', label: 'Predict' },
          { to: '/bracket', label: 'Bracket' },
          { to: '/more', label: 'More' },
        ].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? item.end : false}
            className={({ isActive }) =>
              isActive ? 'bottom-link is-active' : 'bottom-link'
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
