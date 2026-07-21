import { useAppData } from '../context/AppData'
import { MatchLab } from '../components/MatchLab'
import { PageHeader } from '../components/PageHeader'

export function MatchPage() {
  const { teams, match, predictMatch } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Match Lab"
        title="Head-to-head engine"
        copy="Expected goals from Elo, attack/defense, and key-player modifiers — then Poisson scorelines."
      />
      <MatchLab teams={teams} match={match} onPredict={predictMatch} embedded />
    </div>
  )
}
