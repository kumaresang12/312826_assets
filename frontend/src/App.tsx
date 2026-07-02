import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Homeid2237190Page from './pages/Homeid2237190Page';

function PlaceholderPage({ name }: { name: string }) {
  return <div style={{ padding: '2rem' }}><h1>{name}</h1><p>Coming soon...</p></div>;
}

function App() {
  const basename = BASE;
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Homeid2237190Page />} />
        <Route path="/agents/new/identity" element={<PlaceholderPage name="Agent Creation - Identity" />} />
        <Route path="/agents/new/intelligence" element={<PlaceholderPage name="Agent Creation - Intelligence" />} />
        <Route path="/agents/new/knowledge" element={<PlaceholderPage name="Agent Creation - Knowledge" />} />
        <Route path="/agents/new/publish" element={<PlaceholderPage name="Agent Creation - Publish" />} />
        <Route path="/marketplace" element={<PlaceholderPage name="Marketplace" />} />
        <Route path="/projects" element={<PlaceholderPage name="Projects" />} />
        <Route path="/favorites" element={<PlaceholderPage name="Favorites" />} />
        <Route path="/worklist" element={<PlaceholderPage name="Worklist" />} />
        <Route path="/dashboard" element={<PlaceholderPage name="Dashboard" />} />
        <Route path="/archives" element={<PlaceholderPage name="Archives" />} />
        <Route path="/chat/:id" element={<PlaceholderPage name="Chat" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;