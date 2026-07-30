import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import CalculationsPage from './pages/CalculationsPage';
import BasicPage from './pages/BasicPage';
import ScientificPage from './pages/ScientificPage';
import LoanPage from './pages/LoanPage';
import CompoundInterestPage from './pages/Compound-interestPage';
import RoiPage from './pages/RoiPage';
import MemoryPage from './pages/MemoryPage';
import SettingsPage from './pages/SettingsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><Navigate to="/calculator" replace /></Layout>} />
        <Route path="/calculator" element={<Layout><BasicPage /></Layout>} />
        <Route path="/scientific" element={<Layout><ScientificPage /></Layout>} />
        <Route path="/loan" element={<Layout><LoanPage /></Layout>} />
        <Route path="/compound-interest" element={<Layout><CompoundInterestPage /></Layout>} />
        <Route path="/roi" element={<Layout><RoiPage /></Layout>} />
        <Route path="/history" element={<Layout><CalculationsPage /></Layout>} />
        <Route path="/memory" element={<Layout><MemoryPage /></Layout>} />
        <Route path="/settings" element={<Layout><SettingsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;