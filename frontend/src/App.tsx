import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TestCasesPage from './pages/Test-casesPage';
import PageObjectsPage from './pages/Page-objectsPage';
import TestExecutionsPage from './pages/Test-executionsPage';
import DefectsPage from './pages/DefectsPage';
import ParityValidationsPage from './pages/Parity-validationsPage';
import TeamMembersPage from './pages/Team-membersPage';
import TrainingSessionsPage from './pages/TrainingSessionsPage';
import DocumentationPage from './pages/DocumentationsPage';
import MeetingsPage from './pages/MeetingsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/test-cases" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/test-cases/:id" element={<Layout><TestCasesPage /></Layout>} />
        <Route path="/page-objects" element={<Layout><PageObjectsPage /></Layout>} />
        <Route path="/page-objects/:id" element={<Layout><PageObjectsPage /></Layout>} />
        <Route path="/test-executions" element={<Layout><TestExecutionsPage /></Layout>} />
        <Route path="/test-executions/:id" element={<Layout><TestExecutionsPage /></Layout>} />
        <Route path="/defects" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/defects/:id" element={<Layout><DefectsPage /></Layout>} />
        <Route path="/parity-validations" element={<Layout><ParityValidationsPage /></Layout>} />
        <Route path="/parity-validations/:id" element={<Layout><ParityValidationsPage /></Layout>} />
        <Route path="/team" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/team/:id" element={<Layout><TeamMembersPage /></Layout>} />
        <Route path="/training" element={<Layout><TrainingSessionsPage /></Layout>} />
        <Route path="/training/:id" element={<Layout><TrainingSessionsPage /></Layout>} />
        <Route path="/documentation" element={<Layout><DocumentationPage /></Layout>} />
        <Route path="/documentation/:id" element={<Layout><DocumentationPage /></Layout>} />
        <Route path="/meetings" element={<Layout><MeetingsPage /></Layout>} />
        <Route path="/meetings/:id" element={<Layout><MeetingsPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;