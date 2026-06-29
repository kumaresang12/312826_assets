import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { BASE } from './api-client';
import Layout from './components/Layout';
import Homeid2237190Page from './pages/Homeid2237190Page';

const basename = BASE;

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/dashboard" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/worklist" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/marketplace" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/projects" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/favorites" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="/archives" element={<Layout><Homeid2237190Page /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;