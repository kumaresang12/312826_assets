import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import ApplicationsPage from './pages/ApplicationsPage';
import SubmitPage from './pages/SubmitPage';
import ReviewPage from './pages/ReviewPage';
import ProgramsPage from './pages/ProgramsPage';
import DocumentsPage from './pages/DocumentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/applications/:id" element={<Layout><SubmitPage /></Layout>} />
        <Route path="/applications/:id/review" element={<Layout><ReviewPage /></Layout>} />
        <Route path="/programs" element={<Layout><ProgramsPage /></Layout>} />
        <Route path="/documents" element={<Layout><DocumentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;