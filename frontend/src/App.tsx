import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function DashboardPage() {
  return <div className="page-stub">Dashboard - Coming Soon</div>;
}
function MarketplacePage() {
  return <div className="page-stub">Marketplace - Coming Soon</div>;
}
function ProjectsPage() {
  return <div className="page-stub">Projects - Coming Soon</div>;
}
function FavoritesPage() {
  return <div className="page-stub">Favorites - Coming Soon</div>;
}
function WorklistGroupedPage() {
  return <div className="page-stub">Worklist Grouped - Coming Soon</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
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