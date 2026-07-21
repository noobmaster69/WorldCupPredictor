import { useAppData } from '../context/AppData'
import { LiveScores } from '../components/LiveScores'
import { PageHeader } from '../components/PageHeader'

export function LivePage() {
  const { fifa, refreshFifa, refreshing, pending } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Live"
        title="Scores & remaining ties"
        copy="Official FIFA calendar feed — refresh anytime for the latest scorelines."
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
