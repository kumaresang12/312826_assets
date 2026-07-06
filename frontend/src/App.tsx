import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WorklistPage from './pages/1558wdefaultPage';
import WorklistTablePage from './pages/WorklistTablePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function MarketplaceStub() {
  return <div className="stub-page">Marketplace (Coming Soon)</div>;
}
function MarketplaceDetailStub() {
  return <div className="stub-page">Marketplace Detail (Coming Soon)</div>;
}
function ProjectsStub() {
  return <div className="stub-page">Projects (Coming Soon)</div>;
}
function ProjectDetailStub() {
  return <div className="stub-page">Project Detail (Coming Soon)</div>;
}
function FavoritesStub() {
  return <div className="stub-page">Favorites (Coming Soon)</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/table" element={<Layout><WorklistTablePage /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplaceStub /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailStub /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsStub /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailStub /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesStub /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;