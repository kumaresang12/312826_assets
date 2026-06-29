import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ModulesPage from './pages/ModulesPage';
import TestCasesPage from './pages/Test-casesPage';
import DefectsPage from './pages/DefectsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/modules" element={<Layout><ModulesPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;