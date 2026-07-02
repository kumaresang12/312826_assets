import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Layout from './components/Layout';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = BASE;

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="placeholder-page">
      <h1>{title}</h1>
      <p>Coming soon...</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/dashboard" element={<Layout><PlaceholderPage title="Dashboard" /></Layout>} />
        <Route path="/worklist" element={<Layout><PlaceholderPage title="Worklist" /></Layout>} />
        <Route path="/marketplace" element={<Layout><PlaceholderPage title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><PlaceholderPage title="Agent Details" /></Layout>} />
        <Route path="/projects" element={<Layout><PlaceholderPage title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><PlaceholderPage title="Project Details" /></Layout>} />
        <Route path="/favorites" element={<Layout><PlaceholderPage title="Favorites" /></Layout>} />
        <Route path="/library" element={<Layout><PlaceholderPage title="Library" /></Layout>} />
        <Route path="/agents/create" element={<Layout><PlaceholderPage title="Create Agent" /></Layout>} />
        <Route path="/agents/:id/edit" element={<Layout><PlaceholderPage title="Edit Agent" /></Layout>} />
        <Route path="/chats/:id" element={<Layout><PlaceholderPage title="Chat" /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;