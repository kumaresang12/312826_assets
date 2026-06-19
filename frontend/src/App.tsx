import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TestSuitesPage from './pages/Test-suitesPage';
import TestCasesPage from './pages/Test-casesPage';
import TestCaseDetailPage from './pages/TestCaseDetailPage';
import TestExecutionsPage from './pages/Test-executionsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/test-suites" element={<Layout><TestSuitesPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/test-cases/:id" element={<Layout><TestCaseDetailPage /></Layout>} />
        <Route path="/test-executions" element={<Layout><TestExecutionsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;