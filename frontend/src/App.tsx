import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import AIStartersPage from './pages/AIStartersPage'
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
function DashboardPage() { return <div className="page-placeholder">Dashboard</div> }
function MarketplacePage() { return <div className="page-placeholder">Marketplace</div> }
function MarketplaceItemDetailPage() { return <div className="page-placeholder">Marketplace Item</div> }
function ProjectsPage() { return <div className="page-placeholder">Projects</div> }
function ProjectDetailPage() { return <div className="page-placeholder">Project Detail</div> }
function FavoritesPage() { return <div className="page-placeholder">Favorites</div> }
function ChatPage() { return <div className="page-placeholder">Chat</div> }
export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/ai-starters" replace />} />
          <Route path="ai-starters" element={<AIStartersPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="marketplace" element={<MarketplacePage />} />
          <Route path="marketplace/:id" element={<MarketplaceItemDetailPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="favorites" element={<FavoritesPage />} />
          <Route path="chats/:id" element={<ChatPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}