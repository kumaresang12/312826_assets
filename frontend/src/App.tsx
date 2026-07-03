import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid01976Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><div className="stub-page">Dashboard - Coming Soon</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div className="stub-page">Marketplace - Coming Soon</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div className="stub-page">Marketplace Detail - Coming Soon</div></Layout>} />
        <Route path="/projects" element={<Layout><div className="stub-page">Projects - Coming Soon</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div className="stub-page">Project Detail - Coming Soon</div></Layout>} />
        <Route path="/favorites" element={<Layout><div className="stub-page">Favorites - Coming Soon</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;