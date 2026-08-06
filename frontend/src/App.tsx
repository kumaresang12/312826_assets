import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ApplicationsPage from './pages/ApplicationsPage';
import BorrowersPage from './pages/BorrowersPage';
import DocumentsPage from './pages/DocumentsPage';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/applications" />} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/borrowers" element={<Layout><BorrowersPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;