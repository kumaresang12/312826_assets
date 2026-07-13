import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import CurrenciesPage from './pages/CurrenciesPage';
import LatestPage from './pages/LatestPage';
import HistoricalPage from './pages/HistoricalPage';
import ConversionsPage from './pages/ConversionsPage';
import FavoritesPage from './pages/FavoritesPage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <Routes>
        <Route path="/" element={<Navigate to="/converter" />} />
        <Route path="/converter" element={<Layout><CurrenciesPage /></Layout>} />
        <Route path="/latest" element={<Layout><LatestPage /></Layout>} />
        <Route path="/historical" element={<Layout><HistoricalPage /></Layout>} />
        <Route path="/conversions" element={<Layout><ConversionsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;