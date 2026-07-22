import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import VerifyPage from './pages/VerifyPage';
import ExpensesPage from './pages/ExpensesPage';
import UploadPage from './pages/UploadPage';
import ReceiptsPage from './pages/ReceiptsPage';
import OcrPage from './pages/OcrPage';
import CategoriesPage from './pages/CategoriesPage';
import WorkspacesPage from './pages/WorkspacesPage';
import MembersPage from './pages/MembersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/expenses" />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/expenses" element={<Layout><ExpensesPage /></Layout>} />
        <Route path="/upload" element={<Layout><UploadPage /></Layout>} />
        <Route path="/receipts" element={<Layout><ReceiptsPage /></Layout>} />
        <Route path="/ocr" element={<Layout><OcrPage /></Layout>} />
        <Route path="/categories" element={<Layout><CategoriesPage /></Layout>} />
        <Route path="/workspaces" element={<Layout><WorkspacesPage /></Layout>} />
        <Route path="/members" element={<Layout><MembersPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;