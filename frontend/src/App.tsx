import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import ProjectsPage from './pages/Chatid8358100Page';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function ArchivedProjectsPage() {
  return <div className="stub-page"><h1>Archived Projects</h1><p>Coming soon...</p></div>;
}
function CreateProjectPage() {
  return <div className="stub-page"><h1>Create Project</h1><p>Coming soon...</p></div>;
}
function ProjectDetailPage() {
  return <div className="stub-page"><h1>Project Detail</h1><p>Coming soon...</p></div>;
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<Layout><ProjectsPage /></Layout>} />
        <Route path="/projects/archived" element={<Layout><ArchivedProjectsPage /></Layout>} />
        <Route path="/projects/new" element={<Layout><CreateProjectPage /></Layout>} />
        <Route path="/projects/:projectId" element={<Layout><ProjectDetailPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}