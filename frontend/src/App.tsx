import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import DashboardPage from './pages/DashboardPage'
const MarketplacePage = () => <div className="page-placeholder">Marketplace</div>
const MarketplaceDetailPage = () => <div className="page-placeholder">Marketplace Detail</div>
const ProjectsPage = () => <div className="page-placeholder">Projects</div>
const ProjectDetailPage = () => <div className="page-placeholder">Project Detail</div>
const FavoritesPage = () => <div className="page-placeholder">Favorites</div>
const ChatPage = () => <div className="page-placeholder">Chat</div>
function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat/:id" element={<Layout><ChatPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}
export default App