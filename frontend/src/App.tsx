import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import MigrationsPage from './pages/MigrationsPage';
import MigrationDetailPage from './pages/MigrationDetailPage';
import ValidationsPage from './pages/ValidationsPage';
import SignoffsPage from './pages/SignoffsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/migrations" replace />} />
        <Route path="/migrations" element={<Layout><MigrationsPage /></Layout>} />
        <Route path="/migrations/:id" element={<Layout><MigrationDetailPage /></Layout>} />
        <Route path="/validations" element={<Layout><ValidationsPage /></Layout>} />
        <Route path="/signoffs" element={<Layout><SignoffsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;