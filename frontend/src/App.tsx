import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
import Desktop95id03786Page from './pages/Desktop95id03786Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function ProjectsPlaceholder() {
  return <div className="page-placeholder">Projects - Coming Soon</div>;
}
function ProjectDetailPlaceholder() {
  return <div className="page-placeholder">Project Detail - Coming Soon</div>;
}
function MarketplacePlaceholder() {
  return <div className="page-placeholder">Marketplace - Coming Soon</div>;
}
function MarketplaceDetailPlaceholder() {
  return <div className="page-placeholder">Marketplace Item - Coming Soon</div>;
}
function FavoritesPlaceholder() {
  return <div className="page-placeholder">Favorites - Coming Soon</div>;
}
function ChatPlaceholder() {
  return <div className="page-placeholder">Chat - Coming Soon</div>;
}
function ChatDetailPlaceholder() {
  return <div className="page-placeholder">Chat Detail - Coming Soon</div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/ai-starters" replace />} />
          <Route path="ai-starters" element={<Desktop95id03786Page />} />
          <Route path="dashboard" element={<Desktop95id03786Page />} />
          <Route path="worklist" element={<WorklistPage />} />
          <Route path="worklist/grouped" element={<WorklistGroupedPage />} />
          <Route path="projects" element={<ProjectsPlaceholder />} />
          <Route path="projects/:id" element={<ProjectDetailPlaceholder />} />
          <Route path="marketplace" element={<MarketplacePlaceholder />} />
          <Route path="marketplace/:id" element={<MarketplaceDetailPlaceholder />} />
          <Route path="favorites" element={<FavoritesPlaceholder />} />
          <Route path="chat" element={<ChatPlaceholder />} />
          <Route path="chat/:id" element={<ChatDetailPlaceholder />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;