import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import TicketsPage from './pages/TicketsPage';
import TeamsPage from './pages/TeamsPage';
import MetricsPage from './pages/MetricsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><MetricsPage /></Layout>} />
        <Route path="/tickets" element={<Layout><TicketsPage /></Layout>} />
        <Route path="/teams" element={<Layout><TeamsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;