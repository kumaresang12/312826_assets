import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WebinarsPage from './pages/WebinarsPage';
import RegistrationsPage from './pages/RegistrationsPage';

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/webinars" element={<WebinarsPage />} />
          <Route path="/registrations" element={<RegistrationsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}