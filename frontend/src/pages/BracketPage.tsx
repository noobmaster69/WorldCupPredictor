import { useAppData } from '../context/AppData'
import { BracketView } from '../components/BracketView'
import { PageHeader } from '../components/PageHeader'

export function BracketPage() {
  const { fifa, refreshFifa, refreshing } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Bracket"
        title={
          fifa?.bracket?.Final?.[0]?.winner
            ? 'Champions bracket'
            : 'Knockout path'
        }
        copy={
          fifa?.counts.remaining === 0
            ? 'Every knockout tie is locked — scroll the rail from Round of 32 to Spain’s Final.'
            : 'Round of 32 through the Final from the official FIFA bracket.'
        }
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
