import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import CandidatesPage from './pages/CandidatesPage';
import PositionsPage from './pages/PositionsPage';
import InterviewsPage from './pages/InterviewsPage';
import { BASE } from './api-client';

const basename = BASE.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/candidates" element={<CandidatesPage />} />
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/interviews" element={<InterviewsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;