import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import './MorePage.css'

const LINKS = [
  { to: '/standings', title: 'Tables', copy: 'Group standings from FIFA results' },
  { to: '/match', title: 'Match Lab', copy: 'Poisson head-to-head predictor' },
  { to: '/teams', title: 'Squads', copy: 'Elo, modifiers, and key players' },
  { to: '/predict', title: 'Predict', copy: 'Monte Carlo champion odds' },
  { to: '/bracket', title: 'Bracket', copy: 'Full knockout tree' },
  { to: '/live', title: 'Live', copy: 'Scores and remaining ties' },
]

export function MorePage() {
  return (
    <div>
      <PageHeader
        kicker="Menu · More"
        title="All functions"
        copy="Jump to any MonteCup tool — also available in the top menu on larger screens."
      />
      <div className="more-grid">
        {LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="more-link">
            <h3>{l.title}</h3>
            <p>{l.copy}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
