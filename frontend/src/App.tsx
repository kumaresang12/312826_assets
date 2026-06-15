import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import ApplicationsPage from './pages/ApplicationsPage';
import ComponentsPage from './pages/ComponentsPage';
import DependenciesPage from './pages/DependenciesPage';
import TrainingProgressPage from './pages/TrainingProgressPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/waves" element={<Layout><WavesPage /></Layout>} />
        <Route path="/applications" element={<Layout><ApplicationsPage /></Layout>} />
        <Route path="/components" element={<Layout><ComponentsPage /></Layout>} />
        <Route path="/training-progress" element={<Layout><TrainingProgressPage /></Layout>} />
        <Route path="/dependencies" element={<Layout><DependenciesPage /></Layout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;