export type Team = {
  id: string
  name: string
  confederation: string
  fifa_rank: number
  elo: number
  attack: number
  defense: number
  host_boost: number
  group?: string
  squad_attack: number
  squad_defense: number
  key_players: {
    name: string
    position: string
    rating: number
    goals_per_90: number
    assists_per_90: number
  }[]
}

export type ProbRow = {
  id: string
  name: string
  probability: number
  pct: number
}

export type MatchPreview = {
  home: string
  away: string
  home_id: string
  away_id: string
  lambda_home: number
  lambda_away: number
  prob_home: number
  prob_draw: number
  prob_away: number
  most_likely_scorelines: { score: string; prob: number }[]
}

export type SimResult = {
  n_sims: number
  model: { name: string; description: string }
  live?: {
    conditioned_on_fifa: boolean
    fetched_at: string
    finished_matches: number
    remaining_matches: number
    remaining: { stage: string; home: string; away: string; status: string }[]
  } | null
  champion: ProbRow[]
  finalist: ProbRow[]
  semifinal: ProbRow[]
  quarterfinal: ProbRow[]
  round_of_16: ProbRow[]
  round_of_32: ProbRow[]
  group_qualify: ProbRow[]
  showcase_match: MatchPreview
}

export type FifaSide = {
  id: string | null
  name: string | null
  score: number | null
  penalty_score?: number | null
  picture?: string | null
}

export type FifaMatch = {
  id: string
  id_stage: string
  match_number: number
  date: string
  match_time: string | null
  status: string
  stage: string
  group: string | null
  home: FifaSide
  away: FifaSide
  winner: string | null
  venue?: string | null
}

export type FifaTournament = {
  source: string
  fetched_at: string
  counts: {
    total: number
    finished: number
    remaining: number
    live: number
  }
  matches: FifaMatch[]
  live: FifaMatch[]
  remaining: FifaMatch[]
  standings: Record<
    string,
    {
      id: string
      name: string
      played: number
      wins: number
      draws: number
      losses: number
      gf: number
      ga: number
      gd: number
      points: number
      rank: number
    }[]
  >
  bracket: Record<string, FifaMatch[]>
}

/** Static Pages build — set VITE_STATIC=true in CI */
const STATIC = import.meta.env.VITE_STATIC === 'true'

const DATA = `${import.meta.env.BASE_URL}data`.replace(/\/?$/, '/')

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`Request failed: ${res.status}`)
  return res.json()
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Request failed: ${res.status}`)
  return res.json()
}

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0
  let fact = 1
  for (let i = 2; i <= k; i++) fact *= i
  return Math.exp(-lambda) * lambda ** k / fact
}

function clientMatchPredict(home: Team, away: Team): MatchPreview {
  const eloH = home.elo + (home.host_boost || 0) * 400
  const eloA = away.elo + (away.host_boost || 0) * 400
  const diff = (eloH - eloA) / 400
  const homeShare = 1 / (1 + 10 ** -diff)
  const total = 2.7
  const formH =
    1.3 *
    ((home.attack * (home.squad_attack || 1)) /
      Math.max(away.defense / (away.squad_defense || 1), 0.45))
  const formA =
    1.3 *
    ((away.attack * (away.squad_attack || 1)) /
      Math.max(home.defense / (home.squad_defense || 1), 0.45))
  const lamH = Math.max(0.15, 0.6 * total * homeShare + 0.4 * formH)
  const lamA = Math.max(0.15, 0.6 * total * (1 - homeShare) + 0.4 * formA)

  let ph = 0
  let pd = 0
  let pa = 0
  const scores: { score: string; prob: number }[] = []
  for (let i = 0; i <= 5; i++) {
    for (let j = 0; j <= 5; j++) {
      const p = poissonPmf(i, lamH) * poissonPmf(j, lamA)
      scores.push({ score: `${i}-${j}`, prob: p })
      if (i > j) ph += p
      else if (i < j) pa += p
      else pd += p
    }
  }
  scores.sort((a, b) => b.prob - a.prob)
  const norm = ph + pd + pa || 1
  return {
    home: home.name,
    away: away.name,
    home_id: home.id,
    away_id: away.id,
    lambda_home: Math.round(lamH * 1000) / 1000,
    lambda_away: Math.round(lamA * 1000) / 1000,
    prob_home: Math.round((ph / norm) * 10000) / 10000,
    prob_draw: Math.round((pd / norm) * 10000) / 10000,
    prob_away: Math.round((pa / norm) * 10000) / 10000,
    most_likely_scorelines: scores.slice(0, 5).map((s) => ({
      score: s.score,
      prob: Math.round(s.prob * 10000) / 10000,
    })),
  }
}

export const api = {
  isStatic: STATIC,

  teams: () =>
    STATIC ? get<Team[]>(`${DATA}teams.json`) : get<Team[]>('/api/teams'),

  groups: () =>
    STATIC
      ? get<Record<string, Team[]>>(`${DATA}groups.json`)
      : get<Record<string, Team[]>>('/api/groups'),

  simulate: async (n_sims = 3000, seed: number | null = 42, use_live = true) => {
    if (STATIC) {
      return get<SimResult>(`${DATA}simulation.json`)
    }
    return post<SimResult>('/api/simulate', { n_sims, seed, use_live })
  },

  match: async (home_id: string, away_id: string) => {
    if (STATIC) {
      const [matchups, teams] = await Promise.all([
        get<Record<string, MatchPreview>>(`${DATA}matchups.json`).catch(
          () => ({} as Record<string, MatchPreview>),
        ),
        get<Team[]>(`${DATA}teams.json`),
      ])
      const key = `${home_id}_${away_id}`
      if (matchups[key]) return matchups[key]
      const home = teams.find((t) => t.id === home_id)
      const away = teams.find((t) => t.id === away_id)
      if (!home || !away) throw new Error('Unknown team')
      return clientMatchPredict(home, away)
    }
    return post<MatchPreview>('/api/match', { home_id, away_id })
  },

  fifaTournament: async (_refresh = false) => {
    if (STATIC) {
      return get<FifaTournament>(`${DATA}tournament.json`)
    }
    return get<FifaTournament>(`/api/fifa/tournament?refresh=${_refresh}`)
  },
}
