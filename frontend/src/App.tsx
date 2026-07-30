import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import TestSuitesPage from './pages/Test-suitesPage';
import TestSuiteDetailPage from './pages/TestSuiteDetailPage';
import TestCasesPage from './pages/Test-casesPage';
import ExecutionsPage from './pages/ExecutionsPage';
import ExecutionDetailPage from './pages/ExecutionDetailPage';
import EnvironmentsPage from './pages/EnvironmentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/test-suites" replace />} />
        <Route path="/test-suites" element={<Layout><TestSuitesPage /></Layout>} />
        <Route path="/test-suites/:id" element={<Layout><TestSuiteDetailPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/environments" element={<Layout><EnvironmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;