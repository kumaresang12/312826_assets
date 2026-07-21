import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import ProjectsList from './components/ProjectsList';
import UsersList from './components/UsersList';
import ProjectForm from './components/ProjectForm';
import UserForm from './components/UserForm';

function Sidebar() {
  const location = useLocation();
  const isProjectsActive = location.pathname.startsWith('/projects') || location.pathname === '/';
  const isUsersActive = location.pathname.startsWith('/users');

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">P</div>
        <span className="sidebar-logo-text">Planify</span>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">MENU</div>
        <nav className="sidebar-nav">
          <Link 
            to="/projects" 
            className={`sidebar-nav-item ${isProjectsActive ? 'active' : ''}`}
          >
            <span className="icon">⊞</span>
            <span>Projects</span>
          </Link>
          <Link 
            to="/users" 
            className={`sidebar-nav-item ${isUsersActive ? 'active' : ''}`}
          >
            <span className="icon">👤</span>
            <span>Users</span>
          </Link>
        </nav>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-section-title">WORKSPACE</div>
        <nav className="sidebar-nav">
          <div className="sidebar-nav-item">
            <span className="icon">⊞</span>
            <span>Dashboard</span>
          </div>
          <div className="sidebar-nav-item">
            <span className="icon">⚙</span>
            <span>Settings</span>
          </div>
        </nav>
      </div>

      <div className="sidebar-user">
        <div 
          className="sidebar-user-avatar" 
          style={{ background: '#FBBF24' }}
        >
          YO
        </div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">You</div>
          <div className="sidebar-user-email">you@acme.com</div>
        </div>
        <div className="sidebar-user-menu">⋮</div>
      </div>
    </aside>
  );
}

function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

function FormLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <main style={{ flex: 1 }}>
        {children}
      </main>
    </div>
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        {/* List views with sidebar */}
        <Route path="/" element={<Navigate to="/projects" replace />} />
        <Route 
          path="/projects" 
          element={
            <MainLayout>
              <ProjectsList />
            </MainLayout>
          } 
        />
        <Route 
          path="/users" 
          element={
            <MainLayout>
              <UsersList />
            </MainLayout>
          } 
        />

        {/* Form views without sidebar */}
        <Route 
          path="/projects/new" 
          element={
            <FormLayout>
              <ProjectForm />
            </FormLayout>
          } 
        />
        <Route 
          path="/projects/:id/edit" 
          element={
            <FormLayout>
              <ProjectForm />
            </FormLayout>
          } 
        />
        <Route 
          path="/users/new" 
          element={
            <FormLayout>
              <UserForm />
            </FormLayout>
          } 
        />
        <Route 
          path="/users/:id/edit" 
          element={
            <FormLayout>
              <UserForm />
            </FormLayout>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
}
