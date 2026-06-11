import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIStartersPage from './pages/AIStartersPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function MarketplacePage() {
  return <div style={{padding:'32px'}}>Marketplace - Coming Soon</div>;
}
function ProjectsPage() {
  return <div style={{padding:'32px'}}>Projects - Coming Soon</div>;
}
function FavoritesPage() {
  return <div style={{padding:'32px'}}>Favorites - Coming Soon</div>;
}
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" replace />} />
        <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;