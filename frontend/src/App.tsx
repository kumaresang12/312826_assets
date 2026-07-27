/**
 * AIRE Worklist - Main App Component
 */
import { Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { UsersDashboard } from './components/UsersDashboard';
import { ProjectForm } from './components/ProjectForm';
import { UserForm } from './components/UserForm';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <Routes>
        <Route path="/" element={<ProjectsDashboard />} />
        <Route path="/projects" element={<ProjectsDashboard />} />
        <Route path="/projects/new" element={<ProjectForm />} />
        <Route path="/projects/:id/edit" element={<ProjectForm />} />
        <Route path="/users" element={<UsersDashboard />} />
        <Route path="/users/new" element={<UserForm />} />
        <Route path="/users/:id/edit" element={<UserForm />} />
      </Routes>
    </div>
  );
}

export default App;
