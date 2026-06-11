import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIChatHomePage from './pages/AIChatHomePage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function Placeholder({ title }: { title: string }) {
  return <div style={{ padding: 32 }}><h1 style={{ font: '500 24px/32px Inter', color: 'var(--color-secondary)' }}>{title}</h1><p style={{ color: 'var(--color-primary)' }}>Coming soon.</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Navigate to="/ai-starters" replace /></Layout>} />
        <Route path="/ai-starters" element={<Layout><AIChatHomePage /></Layout>} />
        <Route path="/dashboard" element={<Layout><Placeholder title="Dashboard" /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><Placeholder title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><Placeholder title="Marketplace Item" /></Layout>} />
        <Route path="/projects" element={<Layout><Placeholder title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><Placeholder title="Project Detail" /></Layout>} />
        <Route path="/favorites" element={<Layout><Placeholder title="Favorites" /></Layout>} />
        <Route path="/chat" element={<Layout><AIChatHomePage /></Layout>} />
        <Route path="/profile" element={<Layout><Placeholder title="Profile" /></Layout>} />
        <Route path="*" element={<Layout><Placeholder title="Not Found" /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}