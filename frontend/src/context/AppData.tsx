import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from 'react'
import {
  api,
  type FifaTournament,
  type MatchPreview,
  type SimResult,
  type Team,
} from '../api'

type AppData = {
  teams: Team[]
  sim: SimResult | null
  fifa: FifaTournament | null
  match: MatchPreview | null
  error: string | null
  sims: number
  setSims: (n: number) => void
  loading: boolean
  pending: boolean
  refreshing: boolean
  clearError: () => void
  rerun: () => void
  refreshFifa: () => Promise<void>
  predictMatch: (home: string, away: string) => Promise<void>
}

const Ctx = createContext<AppData | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [teams, setTeams] = useState<Team[]>([])
  const [sim, setSim] = useState<SimResult | null>(null)
  const [fifa, setFifa] = useState<FifaTournament | null>(null)
  const [match, setMatch] = useState<MatchPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sims, setSims] = useState(3000)
  const [pending, startTransition] = useTransition()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [t, s, f] = await Promise.all([
          api.teams(),
          api.simulate(3000, 42, true),
          api.fifaTournament(true),
        ])
        if (cancelled) return
        setTeams(t)
        setSim(s)
        setFifa(f)
        setMatch(s.showcase_match)
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : 'Could not reach the prediction API. Is the backend running?',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const rerun = useCallback(() => {
    setError(null)
    startTransition(async () => {
      try {
        const s = await api.simulate(sims, Math.floor(Math.random() * 1e9), true)
        setSim(s)
        setMatch(s.showcase_match)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Simulation failed')
      }
    })
  }, [sims])

  const refreshFifa = useCallback(async () => {
    setRefreshing(true)
    setError(null)
    try {
      const [f, s] = await Promise.all([
        api.fifaTournament(true),
        api.simulate(sims, Math.floor(Math.random() * 1e9), true),
      ])
      setFifa(f)
      setSim(s)
      setMatch(s.showcase_match)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'FIFA refresh failed')
    } finally {
      setRefreshing(false)
    }
  }, [sims])

  const predictMatch = useCallback(async (home: string, away: string) => {
    try {
      const m = await api.match(home, away)
      setMatch(m)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Match prediction failed')
    }
  }, [])

  const value = useMemo(
    () => ({
      teams,
      sim,
      fifa,
      match,
      error,
      sims,
      setSims,
      loading,
      pending,
      refreshing,
      clearError,
      rerun,
      refreshFifa,
      predictMatch,
    }),
    [
      teams,
      sim,
      fifa,
      match,
      error,
      sims,
      loading,
      pending,
      refreshing,
      clearError,
      rerun,
      refreshFifa,
      predictMatch,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppData() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
