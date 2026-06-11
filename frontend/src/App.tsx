import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid0470Page';
import DashboardPage from './pages/DashboardPage';

function Placeholder({ title }: { title: string }) {
  return <div style={{ padding: 32 }}><h1>{title}</h1><p>Coming soon.</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Layout><Navigate to="/dashboard" replace /></Layout>} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><Placeholder title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><Placeholder title="Marketplace Item" /></Layout>} />
        <Route path="/projects" element={<Layout><Placeholder title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><Placeholder title="Project Detail" /></Layout>} />
        <Route path="/favorites" element={<Layout><Placeholder title="Favorites" /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}