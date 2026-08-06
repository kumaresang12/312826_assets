import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import MetricsPage from './pages/MetricsPage';
import TicketsPage from './pages/TicketsPage';
import AgentsPage from './pages/AgentsPage';
import CustomersPage from './pages/CustomersPage';
import './App.css';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
  
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<MetricsPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/agents" element={<AgentsPage />} />
          <Route path="/customers" element={<CustomersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;