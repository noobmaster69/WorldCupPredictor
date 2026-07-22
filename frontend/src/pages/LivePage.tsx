import { useAppData } from '../context/AppData'
import { LiveScores } from '../components/LiveScores'
import { PageHeader } from '../components/PageHeader'

export function LivePage() {
  const { fifa, refreshFifa, refreshing, pending } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Live"
        title={
          fifa && fifa.counts.remaining === 0
            ? 'Final scoreboard'
            : 'Scores & remaining ties'
        }
        copy={
          fifa && fifa.counts.remaining === 0
            ? 'World Cup 2026 is complete — browse the last results from the official FIFA feed.'
            : 'Official FIFA calendar feed — refresh anytime for the latest scorelines.'
        }
        actions={
          <button
            type="button"
            className="cta-primary"
            onClick={() => void refreshFifa()}
            disabled={refreshing || pending}
          >
            {refreshing ? 'Refreshing…' : 'Refresh FIFA'}
          </button>
        }
      />
      <LiveScores
        data={fifa}
        onRefresh={() => void refreshFifa()}
        refreshing={refreshing || pending}
        embedded
      />
    </div>
  )
}
