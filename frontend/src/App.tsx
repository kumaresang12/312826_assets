import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Desktop95id03786Page from './pages/Desktop95id03786Page';
import WorklistPage from './pages/WorklistPage';
import WorklistGroupedPage from './pages/WorklistGroupedPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Desktop95id03786Page /></Layout>} />
        <Route path="/dashboard" element={<Layout><Desktop95id03786Page /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/worklist/grouped" element={<Layout><WorklistGroupedPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><div>Marketplace Page</div></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><div>Marketplace Item Detail</div></Layout>} />
        <Route path="/projects" element={<Layout><div>Projects Page</div></Layout>} />
        <Route path="/projects/:id" element={<Layout><div>Project Detail</div></Layout>} />
        <Route path="/favorites" element={<Layout><div>Favorites Page</div></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;