import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultPage';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import MarketplacePage from './pages/MarketplacePage';
import FavoritesPage from './pages/FavoritesPage';
import ClientDetailPage from './pages/ClientDetailPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function ProjectDetailStub() {
  return <div className="stub-page"><h2>Project Detail</h2><p>Coming soon...</p></div>;
}
function MarketplaceDetailStub() {
  return <div className="stub-page"><h2>Marketplace Detail</h2><p>Coming soon...</p></div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailStub /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailStub /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
        <Route path="/clients/:id" element={<Layout><ClientDetailPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;