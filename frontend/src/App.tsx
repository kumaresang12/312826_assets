import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ForecastsPage from './pages/ForecastsPage';
import ForecastDetailPage from './pages/ForecastDetailPage';
import TestCasesPage from './pages/TestCasesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/forecasts" element={<Layout><ForecastsPage /></Layout>} />
        <Route path="/forecasts/:id" element={<Layout><ForecastDetailPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;