import { useAppData } from '../context/AppData'
import { BracketView } from '../components/BracketView'
import { PageHeader } from '../components/PageHeader'

export function BracketPage() {
  const { fifa, refreshFifa, refreshing } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Bracket"
        title="Knockout path"
        copy="Round of 32 through the Final from the official FIFA bracket."
        actions={
          <button
            type="button"
            className="cta-primary"
            onClick={() => void refreshFifa()}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      />
      <BracketView data={fifa} embedded />
    </div>
  )
}
