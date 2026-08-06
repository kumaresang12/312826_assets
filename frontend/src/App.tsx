import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ConvertPage from './pages/ConvertPage';
import ConversionsPage from './pages/ConversionsPage';
import FavoritePairsPage from './pages/Favorite-pairsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><ConvertPage /></Layout>} />
        <Route path="/history" element={<Layout><ConversionsPage /></Layout>} />
        <Route path="/favorites" element={<Layout><FavoritePairsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;