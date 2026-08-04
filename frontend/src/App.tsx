import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import PendingPage from './pages/PendingPage';
import PersonalPage from './pages/PersonalPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/approvals" element={<PendingPage />} />
          <Route path="/reports" element={<PersonalPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;