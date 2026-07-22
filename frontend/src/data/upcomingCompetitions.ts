export type UpcomingCompetition = {
  id: string
  when: string
  division: string
  name: string
  detail: string
  tag: string
}

/** Post–World Cup calendar across club, continental, women’s, and youth football. */
export const UPCOMING_COMPETITIONS: UpcomingCompetition[] = [
  {
    id: 'ucl-2627',
    when: 'Aug 2026',
    division: 'Club · Men',
    name: 'UEFA Champions League 2026/27',
    detail: 'League phase kicks off across Europe as clubs chase Istanbul 2027.',
    tag: 'UEFA',
  },
  {
    id: 'big5-2627',
    when: 'Aug 2026',
    division: 'Club · Men',
    name: 'Big-five domestic leagues',
    detail: 'Premier League, La Liga, Serie A, Bundesliga, and Ligue 1 open the new season.',
    tag: 'Domestic',
  },
  {
    id: 'uwcl-2627',
    when: 'Sep 2026',
    division: 'Club · Women',
    name: 'UEFA Women’s Champions League',
    detail: 'Group nights return for Europe’s top women’s clubs.',
    tag: 'UEFA',
  },
  {
    id: 'unl-2626',
    when: 'Sep–Nov 2026',
    division: 'Nations · Men',
    name: 'UEFA Nations League league phase',
    detail: 'European nations restart the international window after the World Cup.',
    tag: 'UEFA',
  },
  {
    id: 'afcon-27',
    when: 'Jan 2027',
    division: 'Continental · Men',
    name: 'Africa Cup of Nations 2027',
    detail: 'CAF’s flagship tournament — next hosts and group draw lock in late 2026.',
    tag: 'CAF',
  },
  {
    id: 'asian-cup-27',
    when: '2027',
    division: 'Continental · Men',
    name: 'AFC Asian Cup 2027',
    detail: 'Saudi Arabia hosts Asia’s championship — qualifiers wrap through 2026.',
    tag: 'AFC',
  },
  {
    id: 'u20-wc-27',
    when: '2027',
    division: 'Youth · Men',
    name: 'FIFA U-20 World Cup',
    detail: 'The next youth World Cup cycle after Chile 2025 — watch the rising class.',
    tag: 'FIFA',
  },
  {
    id: 'wwc-27',
    when: 'Jun–Jul 2027',
    division: 'Nations · Women',
    name: 'FIFA Women’s World Cup 2027',
    detail: 'Brazil hosts the expanded women’s tournament — the next global showpiece.',
    tag: 'FIFA',
  },
  {
    id: 'copa-28',
    when: '2028',
    division: 'Continental · Men',
    name: 'Copa América 2028',
    detail: 'CONMEBOL’s next edition after the World Cup hangover settles.',
    tag: 'CONMEBOL',
  },
  {
    id: 'euro-28',
    when: 'Jun–Jul 2028',
    division: 'Continental · Men',
    name: 'UEFA Euro 2028',
    detail: 'United Kingdom & Ireland — Europe’s championship returns two years post-WC.',
    tag: 'UEFA',
  },
]
