import { useState } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { LayoutGrid, Users } from 'lucide-react';
import ProjectsPage from './components/ProjectsPage';
import UsersPage from './components/UsersPage';
import ProjectForm from './components/ProjectForm';
import UserForm from './components/UserForm';

function Sidebar() {
  const location = useLocation();
  const isProjectsActive = location.pathname === '/' || location.pathname.startsWith('/projects');
  const isUsersActive = location.pathname.startsWith('/users');

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">P</div>
        <span className="sidebar-brand">Planify</span>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-title">MENU</div>
        <Link
          to="/projects"
          className={`sidebar-nav-item ${isProjectsActive ? 'active' : ''}`}
        >
          <LayoutGrid size={14} />
          <span>Projects</span>
        </Link>
        <Link
          to="/users"
          className={`sidebar-nav-item ${isUsersActive ? 'active' : ''}`}
        >
          <Users size={14} />
          <span>Users</span>
        </Link>

        <div className="sidebar-section-title">WORKSPACE</div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div
            className="avatar avatar-lg"
            style={{ backgroundColor: '#818CF8' }}
          >
            YO
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">You</div>
            <div className="sidebar-user-email">you@acme.com</div>
          </div>
          <button className="sidebar-menu-btn">⋮</button>
        </div>
      </div>
    </aside>
  );
}

function PageHeader() {
  const location = useLocation();
  const [projectSearch, setProjectSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  // Determine page title and breadcrumb
  const getHeaderContent = () => {
    if (location.pathname === '/projects/new') {
      return {
        breadcrumb: (
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Create project</span>
          </div>
        ),
        actions: null,
      };
    }
    if (location.pathname.match(/^\/projects\/[^/]+\/edit$/)) {
      return {
        breadcrumb: (
          <div className="breadcrumb">
            <Link to="/projects" className="breadcrumb-link">Projects</Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Edit project</span>
          </div>
        ),
        actions: null,
      };
    }
    if (location.pathname === '/users/new') {
      return {
        breadcrumb: (
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Add user</span>
          </div>
        ),
        actions: null,
      };
    }
    if (location.pathname.match(/^\/users\/[^/]+\/edit$/)) {
      return {
        breadcrumb: (
          <div className="breadcrumb">
            <Link to="/users" className="breadcrumb-link">Users</Link>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Edit user</span>
          </div>
        ),
        actions: null,
      };
    }
    if (location.pathname === '/users' || location.pathname.startsWith('/users')) {
      return {
        breadcrumb: <span className="page-title">Users</span>,
        actions: (
          <div className="page-header-actions">
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search users…"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <Link to="/users/new" className="btn btn-primary">
              + Add user
            </Link>
          </div>
        ),
      };
    }
    // Default: Projects
    return {
      breadcrumb: <span className="page-title">Projects</span>,
      actions: (
        <div className="page-header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="🔍 Search projects…"
            value={projectSearch}
            onChange={(e) => setProjectSearch(e.target.value)}
          />
          <Link to="/projects/new" className="btn btn-primary">
            + New project
          </Link>
        </div>
      ),
    };
  };

  const { breadcrumb, actions } = getHeaderContent();

  return (
    <header className="page-header">
      {breadcrumb}
      {actions}
    </header>
  );
}

function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <PageHeader />
        <div className="table-container">
          <Routes>
            <Route path="/" element={<Navigate to="/projects" replace />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/new" element={<ProjectForm />} />
            <Route path="/projects/:id/edit" element={<ProjectForm />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/users/new" element={<UserForm />} />
            <Route path="/users/:id/edit" element={<UserForm />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
