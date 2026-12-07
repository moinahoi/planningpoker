import { Routes, Route, Navigate } from 'react-router'
import HomePage from './pages/HomePage'
import GameRoom from './pages/GameRoom'

function App() {
  return (
    <div className="min-h-screen bg-[#04060a] text-slate-100">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/invite/:gameId" element={<HomePage />} />
        <Route path="/game/:gameId" element={<GameRoom />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <p className="pointer-events-none fixed bottom-1 right-2 z-50 font-mono text-[10px] text-slate-400/60">
        v{__APP_VERSION__}
      </p>
    </div>
  )
}

export default App
