import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import TimezonesPage from './pages/TimezonesPage';
import ConversionsPage from './pages/ConversionsPage';
import FavoritesPage from './pages/FavoritesPage';
import { BASE } from './api-client';

function App() {
  const basename = BASE || '/';
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/convert" replace />} />
          <Route path="/convert" element={<TimezonesPage />} />
          <Route path="/history" element={<ConversionsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;