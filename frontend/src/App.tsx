import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import WorklistPage from './pages/1558wdefaultid0470Page'
import WorklistGroupedPage from './pages/WorklistGroupedPage'
import AIStartersPage from './pages/AIStartersPage'
function DashboardPage() { return <div>Dashboard</div> }
function MarketplacePage() { return <div>Marketplace</div> }
function MarketplaceItemDetailPage() { return <div>Marketplace Item</div> }
function ProjectsPage() { return <div>Projects</div> }
function ProjectDetailPage() { return <div>Project Detail</div> }
function FavoritesPage() { return <div>Favorites</div> }
function ChatsPage() { return <div>Chats</div> }
function ChatDetailPage() { return <div>Chat Detail</div> }
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" />} />
        <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceItemDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/chats" element={<Layout><ChatsPage /></Layout>} />
        <Route path="/chats/:id" element={<Layout><ChatDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}