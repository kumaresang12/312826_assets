import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import JobDashboard from './components/JobDashboard';
import MyWorklist from './components/MyWorklist';
import ProjectsList from './components/ProjectsList';
import ProjectForm from './components/ProjectForm';
import UsersList from './components/UsersList';
import UserForm from './components/UserForm';
import EmployeeProfiles from './components/EmployeeProfiles';
import TicketsList from './components/TicketsList';
import AssignEmployee from './components/AssignEmployee';

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          {/* Dashboard */}
          <Route path="/" element={<JobDashboard />} />
          
          {/* Worklist */}
          <Route path="/worklist" element={<MyWorklist />} />
          
          {/* Projects */}
          <Route path="/projects" element={<ProjectsList />} />
          <Route path="/projects/new" element={<ProjectForm />} />
          <Route path="/projects/:id" element={<ProjectForm />} />
          <Route path="/projects/:id/edit" element={<ProjectForm />} />
          
          {/* Users */}
          <Route path="/users" element={<UsersList />} />
          <Route path="/users/new" element={<UserForm />} />
          <Route path="/users/:id/edit" element={<UserForm />} />
          
          {/* Employees */}
          <Route path="/employees" element={<EmployeeProfiles />} />
          <Route path="/employees/new" element={<EmployeeProfiles />} />
          <Route path="/employees/:id" element={<EmployeeProfiles />} />
          <Route path="/employees/:id/edit" element={<EmployeeProfiles />} />
          
          {/* Tickets */}
          <Route path="/tickets" element={<TicketsList />} />
          <Route path="/tickets/assign" element={<TicketsList />} />
          <Route path="/tickets/:ticketId/assign" element={<AssignEmployee />} />
        </Routes>
      </main>
    </div>
  );
}
