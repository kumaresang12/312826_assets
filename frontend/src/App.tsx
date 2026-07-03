import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid01976Page';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><div className="stub-page">Dashboard (stub)</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div className="stub-page">Marketplace (stub)</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div className="stub-page">Marketplace Detail (stub)</div></Layout>} />
        <Route path="/projects" element={<Layout><div className="stub-page">Projects (stub)</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div className="stub-page">Project Detail (stub)</div></Layout>} />
        <Route path="/favorites" element={<Layout><div className="stub-page">Favorites (stub)</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;