import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import PipelinesPage from './pages/PipelinesPage';
import TriggerPage from './pages/TriggerPage';
import BuildsPage from './pages/BuildsPage';
import CancelPage from './pages/CancelPage';
import EnvironmentsPage from './pages/EnvironmentsPage';
const basename = import.meta.env.BASE_URL.replace(/\/$/, '');
function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/pipelines" replace />} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><TriggerPage /></Layout>} />
        <Route path="/builds" element={<Layout><BuildsPage /></Layout>} />
        <Route path="/builds/:id" element={<Layout><CancelPage /></Layout>} />
        <Route path="/environments" element={<Layout><EnvironmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;