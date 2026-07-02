import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/dashboard" element={<Layout><div>Dashboard Page</div></Layout>} />
        <Route path="/worklist" element={<Layout><div>Worklist Page</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace Page</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div>Marketplace Agent Detail Page</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects Page</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail Page</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites Page</div></Layout>} />
        <Route path="/library" element={<Layout><div>Library Page</div></Layout>} />
        <Route path="/agents/create" element={<Layout><div>Agent Creation Wizard</div></Layout>} />
        <Route path="/agents/:id/edit" element={<Layout><div>Agent Edit Page</div></Layout>} />
        <Route path="/chats/:id" element={<Layout><div>Chat Page</div></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;