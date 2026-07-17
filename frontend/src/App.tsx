import { Routes, Route, Navigate } from 'react-router-dom';
import ProjectsListPage from './components/ProjectsListPage';
import EditProjectPage from './components/EditProjectPage';
import UsersListPage from './components/UsersListPage';
import EditUserPage from './components/EditUserPage';

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route path="/projects" element={<ProjectsListPage />} />
        <Route path="/projects/new" element={<EditProjectPage />} />
        <Route path="/projects/:id" element={<EditProjectPage />} />
        <Route path="/users" element={<UsersListPage />} />
        <Route path="/users/invite" element={<EditUserPage />} />
        <Route path="/users/:id" element={<EditUserPage />} />
      </Routes>
    </div>
  );
}

export default App;
