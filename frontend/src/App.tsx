import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function DashboardStub() {
  return <div className="stub-page"><h2>Dashboard</h2><p>Coming soon...</p></div>;
}
function WorklistGroupedStub() {
  return <div className="stub-page"><h2>Worklist Grouped View</h2><p>Coming soon...</p></div>;
}
function MarketplaceStub() {
  return <div className="stub-page"><h2>Marketplace</h2><p>Coming soon...</p></div>;
}
function ProjectsStub() {
  return <div className="stub-page"><h2>Projects</h2><p>Coming soon...</p></div>;
}
function FavoritesStub() {
  return <div className="stub-page"><h2>Favorites</h2><p>Coming soon...</p></div>;
}
function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardStub /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedStub /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplaceStub /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsStub /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesStub /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;