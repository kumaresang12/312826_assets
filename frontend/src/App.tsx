import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import AgePage from './pages/AgePage';
import AnniversaryPage from './pages/AnniversaryPage';
import ElapsedPage from './pages/ElapsedPage';
import HistoryPage from './pages/HistoryPage';
import SavedDatesPage from './pages/Saved-datesPage';
import SharePage from './pages/SharePage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/calculator/age" replace />} />
          <Route path="calculator/age" element={<AgePage />} />
          <Route path="calculator/anniversary" element={<AnniversaryPage />} />
          <Route path="calculator/elapsed" element={<ElapsedPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="saved-dates" element={<SavedDatesPage />} />
          <Route path="share/:code" element={<SharePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
export default App;