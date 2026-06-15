import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Layout from './components/Layout';
import AIStartersPage from './pages/AIStartersPage';
import WorklistPage from './pages/1558wdefaultid0470Page';
import WorklistGroupedPage from './pages/WorklistGroupedPage';

const basename = BASE || '/';

function PlaceholderPage({ title }: { title: string }) {
  return <div style={{ padding: '2rem' }}><h1>{title}</h1><p>Coming soon...</p></div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/ai-starters" replace />} />
        <Route path="/ai-starters" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><PlaceholderPage title="Dashboard" /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><PlaceholderPage title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><PlaceholderPage title="Marketplace Item" /></Layout>} />
        <Route path="/projects" element={<Layout><PlaceholderPage title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><PlaceholderPage title="Project Detail" /></Layout>} />
        <Route path="/favorites" element={<Layout><PlaceholderPage title="Favorites" /></Layout>} />
        <Route path="/chats/:id" element={<Layout><PlaceholderPage title="Chat" /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;