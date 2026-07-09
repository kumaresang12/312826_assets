import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetailPage from './pages/TicketDetailPage';
import CustomersPage from './pages/CustomersPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tickets" element={<Layout><TicketsPage /></Layout>} />
        <Route path="/tickets/:id" element={<Layout><TicketDetailPage /></Layout>} />
        <Route path="/customers" element={<Layout><CustomersPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;