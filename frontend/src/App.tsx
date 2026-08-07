import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import OnboardingsPage from './pages/OnboardingsPage';
import OnboardingDetailPage from './pages/OnboardingDetailPage';
import TasksPage from './pages/TasksPage';
import ExceptionsPage from './pages/ExceptionsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/onboardings" element={<Layout><OnboardingsPage /></Layout>} />
        <Route path="/onboardings/:id" element={<Layout><OnboardingDetailPage /></Layout>} />
        <Route path="/tasks" element={<Layout><TasksPage /></Layout>} />
        <Route path="/exceptions" element={<Layout><ExceptionsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;