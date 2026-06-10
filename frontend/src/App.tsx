import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import AIStartersPage from './pages/AIStartersPage'
function DashboardPage() { return <div className="page-placeholder">Dashboard</div> }
function MarketplacePage() { return <div className="page-placeholder">Marketplace</div> }
function MarketplaceDetailPage() { return <div className="page-placeholder">Marketplace Detail</div> }
function ProjectsPage() { return <div className="page-placeholder">Projects</div> }
function ProjectDetailPage() { return <div className="page-placeholder">Project Detail</div> }
function FavoritesPage() { return <div className="page-placeholder">Favorites</div> }
function ChatPage() { return <div className="page-placeholder">Chat</div> }
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chats/:id" element={<Layout><ChatPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}