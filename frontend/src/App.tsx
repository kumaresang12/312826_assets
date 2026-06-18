import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { BASE } from './api-client';
import { AgentCreationProvider } from './contexts/AgentCreationWizardContext';
import HomePage from './pages/HomePage';
import WorklistPage from './pages/WorklistPage';
import MarketplacePage from './pages/MarketplacePage';
import ProjectsPage from './pages/ProjectsPage';
import FavoritesPage from './pages/FavoritesPage';
import AgentCreateIdentityPage from './pages/AgentCreateIdentityPage';
import NotificationsPage from './pages/NotificationsPage';
import AgentCreateInstructionsPage from './pages/AgentCreateInstructionsPage';
import ChatDetailPage from './pages/ChatDetailPage';
import AgentCreateIntelligencePage from './pages/AgentCreateIntelligencePage';
import AgentCreateKnowledgePage from './pages/AgentCreateKnowledgePage';
import AgentCreatePreviewPage from './pages/AgentCreatePreviewPage';
import AgentCreatePublishPage from './pages/AgentCreatePublishPage';

const basename = BASE || '/';


function AgentCreationWizardWrapper() {
  return <AgentCreationProvider><Outlet /></AgentCreationProvider>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/worklist" element={<WorklistPage />} />
        <Route path="/marketplace" element={<MarketplacePage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/chats/:id" element={<ChatDetailPage />} />
        <Route element={<AgentCreationWizardWrapper />}>
          <Route path="/agents/new" element={<AgentCreateIdentityPage />} />
          <Route path="/agents/:id/instructions" element={<AgentCreateInstructionsPage />} />
          <Route path="/agents/:id/intelligence" element={<AgentCreateIntelligencePage />} />
          <Route path="/agents/:id/knowledge" element={<AgentCreateKnowledgePage />} />
          <Route path="/agents/:id/preview" element={<AgentCreatePreviewPage />} />
          <Route path="/agents/:id/publish" element={<AgentCreatePublishPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;