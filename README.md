# MonteCup — World Cup 2026 Predictor

Predict the 2026 FIFA World Cup with a **Monte Carlo** tournament simulator (what you likely meant by “Montenegro algorithm”), powered by:

1. **Elo ratings** — national team strength, plus host boosts for USA / Mexico / Canada  
2. **Poisson match model** — expected goals → scoreline & 1X2 probabilities  
3. **Player squad modifiers** — key-player ratings, goals/assists/xG per 90 nudge attack & defense  
4. **Full-bracket Monte Carlo** — replay groups → best thirds → R32 → final thousands of times  

## Quick start

### Backend (Python)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

CLI smoke test:

```bash
cd backend
source .venv/bin/activate
python run_sim.py --sims 2000
```

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server proxies `/api` to the FastAPI backend.

### GitHub Pages

The site deploys from `.github/workflows/deploy-pages.yml`. On each push to `main` (and on a schedule), CI:

1. Pulls the latest FIFA calendar  
2. Runs the Monte Carlo export  
3. Builds the React app with `VITE_STATIC=true`  
4. Publishes to GitHub Pages  

Live URL (after the first successful deploy):  
`https://<your-user>.github.io/WorldCupPredictor/`

Pages serves a static snapshot (no Python server). Use **Refresh** locally with the backend for live API calls.

### On your phone (same Wi‑Fi)

Both servers listen on all interfaces (`0.0.0.0`). On your Mac, find your LAN IP:

```bash
ipconfig getifaddr en0
```

Then on your iPhone open `http://YOUR_LAN_IP:5173` (example: `http://192.168.1.42:5173`).

## Live FIFA data

The backend pulls the official FIFA calendar (`api.fifa.com`, competition `17`, season `285023`) for:

- Match scores & status
- Knockout bracket
- Group standings (from First Stage results)
- Remaining ties (e.g. Final / Bronze)

Monte Carlo odds are **conditioned on finished FIFA results** by default (`use_live: true`).

| Endpoint | Description |
|----------|-------------|
| `GET /api/fifa/tournament` | Full live package |
| `GET /api/fifa/matches` | All / filtered matches |
| `GET /api/fifa/standings` | Group tables |
| `GET /api/fifa/bracket` | Knockout tree |
| `GET /api/fifa/live` | Live + remaining |

## API

| Endpoint | Description |
|----------|-------------|
| `GET /api/teams` | Teams, Elo, squad mods, key players |
| `GET /api/groups` | 12 World Cup groups |
| `GET /api/players?team=ARG` | Player statistics |
| `POST /api/match` | `{ "home_id", "away_id" }` → Poisson prediction |
| `POST /api/simulate` | `{ "n_sims", "seed" }` → tournament probabilities |

## Project layout

```
backend/
  app/
    models/          # Elo, Poisson, Monte Carlo, squad
    data/            # teams, groups, players JSON
    main.py          # FastAPI
frontend/            # MonteCup UI
```

## Notes

- Ratings and player stats are curated estimates for modeling — not live FIFA feeds.  
- Knockouts are Elo-seeded after qualification so champion odds reflect squad quality (not a fixed death-bracket artifact).  
- Predictions are statistical estimates, not betting advice.
