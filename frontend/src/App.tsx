import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './pages/1558wdefaultPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function PlaceholderPage({ name }: { name: string }) {
  return <div style={{ padding: '2rem' }}><h2>{name}</h2><p>Coming soon...</p></div>;
}

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/worklist" replace />} />
        <Route path="/worklist" element={<Layout><WorklistPage /></Layout>} />
        <Route path="/dashboard" element={<Layout><PlaceholderPage name="Dashboard" /></Layout>} />
        <Route path="/marketplace" element={<Layout><PlaceholderPage name="Marketplace" /></Layout>} />
        <Route path="/marketplace/:id" element={<Layout><PlaceholderPage name="Marketplace Item" /></Layout>} />
        <Route path="/projects" element={<Layout><PlaceholderPage name="Projects" /></Layout>} />
        <Route path="/projects/:id" element={<Layout><PlaceholderPage name="Project Detail" /></Layout>} />
        <Route path="/favorites" element={<Layout><PlaceholderPage name="Favorites" /></Layout>} />
        <Route path="/archives" element={<Layout><PlaceholderPage name="Archives" /></Layout>} />
        <Route path="/chat/:id" element={<Layout><PlaceholderPage name="Chat" /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;