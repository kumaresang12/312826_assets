import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

const DashboardPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Dashboard Page</div> }));
const WorklistPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Worklist Page</div> }));
const MarketplacePage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Marketplace Page</div> }));
const MarketplaceAgentDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Marketplace Agent Detail</div> }));
const ProjectsPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Projects Page</div> }));
const ProjectDetailPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Project Detail</div> }));
const FavoritesPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Favorites Page</div> }));
const ChatPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Chat Page</div> }));
const AgentCreationWizard = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Agent Creation</div> }));
const AgentEditPage = lazy(() => Promise.resolve({ default: () => <div className="placeholder-page">Agent Edit</div> }));

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Suspense fallback={<div className="loading-spinner">Loading...</div>}>
        <Routes>
          <Route path="/" element={<Homeid2237190Page />} />
          <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
          <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
          <Route path="/marketplace" element={<Layout><MarketplacePage /></Layout>} />
          <Route path="/marketplace/:id" element={<Layout><MarketplaceAgentDetailPage /></Layout>} />
          <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
          <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
          <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
          <Route path="/chats/:id" element={<Layout><ChatPage /></Layout>} />
          <Route path="/agents/create" element={<AgentCreationWizard />} />
          <Route path="/agents/:id/edit" element={<AgentEditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;