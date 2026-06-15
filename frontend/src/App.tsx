import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import PlaywrightTestsPage from './pages/Playwright-testsPage';
import PlaywrightTestDetailPage from './pages/PlaywrightTestDetailPage';
import PageObjectsPage from './pages/Page-objectsPage';
import PageObjectDetailPage from './pages/PageObjectDetailPage';
import SeleniumTestsPage from './pages/Selenium-testsPage';
import SeleniumTestDetailPage from './pages/SeleniumTestDetailPage';
import TestExecutionsPage from './pages/Test-executionsPage';
import ExecutionDetailPage from './pages/ExecutionDetailPage';
import DefectsPage from './pages/DefectsPage';
import DefectDetailPage from './pages/DefectDetailPage';
import ParityValidationsPage from './pages/Parity-validationsPage';
import ParityValidationDetailPage from './pages/ParityValidationDetailPage';
import TeamMembersPage from './pages/Team-membersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/playwright-tests" element={<Layout><PlaywrightTestsPage /></Layout>} />
        <Route path="/playwright-tests/:id" element={<Layout><PlaywrightTestDetailPage /></Layout>} />
        <Route path="/page-objects" element={<Layout><PageObjectsPage /></Layout>} />
        <Route path="/page-objects/:id" element={<Layout><PageObjectDetailPage /></Layout>} />
        <Route path="/selenium-tests" element={<Layout><SeleniumTestsPage /></Layout>} />
        <Route path="/selenium-tests/:id" element={<Layout><SeleniumTestDetailPage /></Layout>} />
        <Route path="/executions" element={<Layout><TestExecutionsPage /></Layout>} />
        <Route path="/executions/:id" element={<Layout><ExecutionDetailPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/defects/:id" element={<Layout><DefectDetailPage /></Layout>} />
        <Route path="/parity" element={<Layout><ParityValidationsPage /></Layout>} />
        <Route path="/parity/:id" element={<Layout><ParityValidationDetailPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;