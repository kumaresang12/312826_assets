import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import DashboardPage from './pages/DashboardPage'
const MarketplacePage = () => <div className="page-placeholder">Marketplace</div>
const ProjectsPage = () => <div className="page-placeholder">Projects</div>
const FavoritesPage = () => <div className="page-placeholder">Favorites</div>
const ChatPage = () => <div className="page-placeholder">Chat</div>
function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPage /></Layout>} />
        <Route path="/chat/:id" element={<Layout><ChatPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}
export default App