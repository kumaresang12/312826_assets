import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ClaimsPage from './pages/ClaimsPage';
import ClaimDetailPage from './pages/SubmitPage';
import ProjectsPage from './pages/ProjectsPage';
import PolicyRulesPage from './pages/Policy-rulesPage';
import EmployeesPage from './pages/EmployeesPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/claims" replace />} />
        <Route path="/claims" element={<Layout><ClaimsPage /></Layout>} />
        <Route path="/claims/:id" element={<Layout><ClaimDetailPage /></Layout>} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/policy-rules" element={<Layout><PolicyRulesPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;