import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIStartersPage from './pages/AIStartersPage';
const Placeholder = ({ title }: { title: string }) => <div style={{ padding: '2rem' }}><h1>{title}</h1><p>Coming soon.</p></div>;
export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/ai-starters" replace />} />
          <Route path="/ai-starters" element={<AIStartersPage />} />
          <Route path="/worklist" element={<WorklistPage />} />
          <Route path="/dashboard" element={<Placeholder title="Dashboard" />} />
          <Route path="/marketplace" element={<Placeholder title="Marketplace" />} />
          <Route path="/marketplace/:id" element={<Placeholder title="Marketplace Item" />} />
          <Route path="/projects" element={<Placeholder title="Projects" />} />
          <Route path="/projects/:id" element={<Placeholder title="Project Detail" />} />
          <Route path="/favorites" element={<Placeholder title="Favorites" />} />
          <Route path="*" element={<Navigate to="/ai-starters" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}