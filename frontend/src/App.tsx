import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import CharactersPage from './pages/CharactersPage';
import QuestsPage from './pages/QuestsPage';
import ItemsPage from './pages/ItemsPage';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/characters" />} />
          <Route path="/characters" element={<CharactersPage />} />
          <Route path="/quests" element={<QuestsPage />} />
          <Route path="/inventory" element={<ItemsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;