import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import PipelinesPage from './pages/PipelinesPage';
import PipelineDetailPage from './pages/PipelineDetailPage';
import EnvironmentsPage from './pages/EnvironmentsPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/:id" element={<Layout><ProjectDetailPage /></Layout>} />
        <Route path="/pipelines" element={<Layout><PipelinesPage /></Layout>} />
        <Route path="/pipelines/:id" element={<Layout><PipelineDetailPage /></Layout>} />
        <Route path="/environments" element={<Layout><EnvironmentsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;