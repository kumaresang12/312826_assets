import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ConversionsPage from './pages/ConversionsPage';
import FavoritesPage from './pages/FavoritesPage';
import MeetingsPage from './pages/MeetingsPage';
import CalendarsPage from './pages/CalendarsPage';
import TimezonesPage from './pages/TimezonesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/conversions" />} />
          <Route path="/conversions" element={<ConversionsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/meetings" element={<MeetingsPage />} />
          <Route path="/calendars" element={<CalendarsPage />} />
          <Route path="/timezones" element={<TimezonesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;