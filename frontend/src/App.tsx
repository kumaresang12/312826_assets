import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultid01976Page';

const basename = BASE || '/';

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><div>Dashboard</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects</div></Layout>} />
        <Route path="/projects/create" element={<Layout><div>Create Project</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites</div></Layout>} />
        <Route path="/archives" element={<Layout><div>Archives</div></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;