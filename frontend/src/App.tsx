import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function DashboardPage() { return <div className="placeholder-page"><h1>Dashboard</h1><p>Coming soon...</p></div>; }
function WorklistGroupedPage() { return <div className="placeholder-page"><h1>Worklist (Grouped)</h1><p>Coming soon...</p></div>; }
function MarketplacePage() { return <div className="placeholder-page"><h1>Marketplace</h1><p>Coming soon...</p></div>; }
function ProjectsPage() { return <div className="placeholder-page"><h1>Projects</h1><p>Coming soon...</p></div>; }
function FavoritesPage() { return <div className="placeholder-page"><h1>Favorites</h1><p>Coming soon...</p></div>; }
function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;