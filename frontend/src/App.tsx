import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/Desktop95id03786Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/worklist" element={<Layout><div>Worklist Page</div></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace Page</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects Page</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail Page</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites Page</div></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;