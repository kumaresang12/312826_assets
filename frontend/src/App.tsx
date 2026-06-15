import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TestCasesPage from './pages/Test-casesPage';
import PageObjectsPage from './pages/Page-objectsPage';
import LocatorsPage from './pages/LocatorsPage';
import ExecutionsPage from './pages/Test-executionsPage';
import ParityValidationsPage from './pages/Parity-validationsPage';
import DefectsPage from './pages/DefectsPage';
import MilestonesPage from './pages/MilestonesPage';
import TeamPage from './pages/Team-membersPage';
import TestCaseDetailPage from './pages/Migration-statsPage';
import PageObjectDetailPage from './pages/Parity-summaryPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/test-cases/:id" element={<Layout><TestCaseDetailPage /></Layout>} />
        <Route path="/page-objects" element={<Layout><PageObjectsPage /></Layout>} />
        <Route path="/page-objects/:id" element={<Layout><PageObjectDetailPage /></Layout>} />
        <Route path="/locators" element={<Layout><LocatorsPage /></Layout>} />
        <Route path="/executions" element={<Layout><ExecutionsPage /></Layout>} />
        <Route path="/parity" element={<Layout><ParityValidationsPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/milestones" element={<Layout><MilestonesPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;