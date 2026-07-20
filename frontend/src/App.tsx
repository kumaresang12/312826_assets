import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import WorklistPage from './components/WorklistPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/worklist" replace />} />
        <Route path="worklist" element={<WorklistPage />} />
        <Route path="dashboard" element={<div style={{ padding: 20 }}>Dashboard - Coming Soon</div>} />
        <Route path="marketplace" element={<div style={{ padding: 20 }}>Marketplace - Coming Soon</div>} />
        <Route path="projects" element={<div style={{ padding: 20 }}>Projects - Coming Soon</div>} />
        <Route path="favorites" element={<div style={{ padding: 20 }}>Favorites - Coming Soon</div>} />
      </Route>
    </Routes>
  );
}

export default App;
