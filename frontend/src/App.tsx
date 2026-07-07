import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistHierarchicalPage from './pages/1558wdefaultPage';
import WorklistFlatPage from './pages/WorklistFlatPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function PlaceholderPage({ title }: { title: string }) {
  return <div className="placeholder-page"><h1>{title}</h1><p>Coming soon...</p></div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><PlaceholderPage title="Dashboard" /></Layout>} />
        <Route path="/worklist" element={<Layout><WorklistHierarchicalPage /></Layout>} />
        <Route path="/worklist/flat" element={<Layout><WorklistFlatPage /></Layout>} />
        <Route path="/marketplace" element={<Layout><PlaceholderPage title="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><PlaceholderPage title="Marketplace Detail" /></Layout>} />
        <Route path="/projects" element={<Layout><PlaceholderPage title="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><PlaceholderPage title="Project Detail" /></Layout>} />
        <Route path="/favorites" element={<Layout><PlaceholderPage title="Favorites" /></Layout>} />
        <Route path="*" element={<Navigate to="/worklist" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;