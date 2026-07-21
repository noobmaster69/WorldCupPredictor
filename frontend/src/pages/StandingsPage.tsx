import { useAppData } from '../context/AppData'
import { StandingsView } from '../components/StandingsView'
import { PageHeader } from '../components/PageHeader'

export function StandingsPage() {
  const { fifa } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Tables"
        title="Group standings"
        copy="Final First Stage tables from official FIFA scorelines."
      />
      <StandingsView data={fifa} embedded />
    </div>
  )
}
