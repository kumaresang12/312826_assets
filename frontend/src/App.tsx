import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import DashboardPage from './pages/DashboardPage'
const ProjectsPage = () => <div className="placeholder-page">Projects</div>
const ProjectDetailPage = () => <div className="placeholder-page">Project Detail</div>
const MarketplacePage = () => <div className="placeholder-page">Marketplace</div>
const MarketplaceItemDetailPage = () => <div className="placeholder-page">Marketplace Item</div>
const FavoritesPage = () => <div className="placeholder-page">Favorites</div>
const ChatPage = () => <div className="placeholder-page">Chat</div>
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chat" element={<Layout><ChatPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}
export default App