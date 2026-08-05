import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TicketsPage from './pages/TicketsPage';
import TicketDetailPage from './pages/TicketDetailPage';
import SupervisorReviewPage from './pages/ReviewsPage';
import AgentsPage from './pages/AgentsPage';
import ProductsPage from './pages/ProductsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/tickets" element={<Layout><TicketsPage /></Layout>} />
        <Route path="/tickets/:id" element={<Layout><TicketDetailPage /></Layout>} />
        <Route path="/supervisor" element={<Layout><SupervisorReviewPage /></Layout>} />
        <Route path="/agents" element={<Layout><AgentsPage /></Layout>} />
        <Route path="/products" element={<Layout><ProductsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;