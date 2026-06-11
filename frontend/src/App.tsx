import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import AIStartersPage from './pages/AIStartersPage';

const Placeholder = ({ title }: { title: string }) => (
  <div style={{ padding: 32 }}><h1>{title}</h1><p>Coming soon.</p></div>
);

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Layout><AIStartersPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><Placeholder title="Dashboard" /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><Placeholder title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><Placeholder title="Marketplace Item" /></Layout>} />
        <Route path="/projects" element={<Layout><Placeholder title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><Placeholder title="Project" /></Layout>} />
        <Route path="/favorites" element={<Layout><Placeholder title="Favorites" /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}