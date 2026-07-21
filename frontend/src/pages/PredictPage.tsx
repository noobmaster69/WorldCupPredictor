import { useAppData } from '../context/AppData'
import { ChampionBoard } from '../components/ChampionBoard'
import { ModelExplainer } from '../components/ModelExplainer'
import { PageHeader } from '../components/PageHeader'

export function PredictPage() {
  const { sim, pending, loading, sims, setSims, rerun } = useAppData()

  return (
    <div>
      <PageHeader
        kicker="Menu · Predict"
        title="Monte Carlo champion odds"
        copy="Simulations lock finished FIFA results and only replay what is still open."
        actions={
          <>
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
              type="button"
              className="cta-primary"
              onClick={rerun}
              disabled={pending || loading}
            >
              {pending ? 'Simulating…' : 'Run again'}
            </button>
          </>
        }
      />

      {sim?.live && (
        <p className="predict-live-note">
          Conditioned on {sim.live.finished_matches} FIFA results
          {sim.live.remaining_matches > 0
            ? ` · ${sim.live.remaining_matches} remaining`
            : ' · tournament complete'}
        </p>
      )}

      {sim ? (
        <>
          <ChampionBoard sim={sim} pending={pending} embedded />
          <ModelExplainer model={sim.model} nSims={sim.n_sims} embedded />
        </>
      ) : (
        <p className="section-copy">{loading ? 'Loading simulation…' : 'No simulation yet.'}</p>
      )}
    </div>
  )
}
