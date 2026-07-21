import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppDataProvider } from './context/AppData'
import { AppShell } from './components/AppShell'
import { HomePage } from './pages/HomePage'
import { LivePage } from './pages/LivePage'
import { PredictPage } from './pages/PredictPage'
import { BracketPage } from './pages/BracketPage'
import { StandingsPage } from './pages/StandingsPage'
import { MatchPage } from './pages/MatchPage'
import { TeamsPage } from './pages/TeamsPage'
import { MorePage } from './pages/MorePage'

export default function App() {
  return (
    <HashRouter>
      <AppDataProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="live" element={<LivePage />} />
            <Route path="predict" element={<PredictPage />} />
            <Route path="bracket" element={<BracketPage />} />
            <Route path="standings" element={<StandingsPage />} />
            <Route path="match" element={<MatchPage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="more" element={<MorePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppDataProvider>
    </HashRouter>
  )
}
