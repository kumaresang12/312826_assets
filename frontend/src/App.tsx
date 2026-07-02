import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = BASE;

function PlaceholderPage({ title }: { title: string }) {
  return <div style={{ padding: '2rem' }}><h1>{title}</h1><p>Coming soon...</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Homeid2237190Page />} />
        <Route path="/agents/new/identity" element={<PlaceholderPage title="Agent Creation - Identity" />} />
        <Route path="/agents/new/intelligence" element={<PlaceholderPage title="Agent Creation - Intelligence" />} />
        <Route path="/agents/new/knowledge" element={<PlaceholderPage title="Agent Creation - Knowledge" />} />
        <Route path="/agents/new/publish" element={<PlaceholderPage title="Agent Creation - Publish" />} />
        <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
        <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
        <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
        <Route path="/worklist" element={<PlaceholderPage title="Worklist" />} />
        <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
        <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
        <Route path="/chat/:id" element={<PlaceholderPage title="Chat" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}