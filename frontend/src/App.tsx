import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProjectsPage from './pages/Chatid8358100Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function DashboardStub() {
  return <div className="stub-page">Dashboard - Coming Soon</div>;
}
function WorklistStub() {
  return <div className="stub-page">Worklist - Coming Soon</div>;
}
function MarketplaceStub() {
  return <div className="stub-page">Marketplace - Coming Soon</div>;
}
function MarketplaceDetailStub() {
  return <div className="stub-page">Marketplace Detail - Coming Soon</div>;
}
function ProjectDetailStub() {
  return <div className="stub-page">Project Detail - Coming Soon</div>;
}
function FavoritesStub() {
  return <div className="stub-page">Favorites - Coming Soon</div>;
}
function ArchivedProjectsStub() {
  return <div className="stub-page">Archived Projects - Coming Soon</div>;
}
function CreateProjectStub() {
  return <div className="stub-page">Create Project - Coming Soon</div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardStub /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistStub /></Layout>} />
        <Route path="/marketplace" element={<Layout><MarketplaceStub /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><MarketplaceDetailStub /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/archived" element={<Layout><ArchivedProjectsStub /></Layout>} />
        <Route path="/projects/new" element={<Layout><CreateProjectStub /></Layout>} />
        <Route path="/projects/:projectId" element={<Layout><ProjectDetailStub /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesStub /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}