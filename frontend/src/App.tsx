import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import EmployeesPage from './pages/EmployeesPage'
import DocumentsPage from './pages/DocumentsPage'
import TasksPage from './pages/TasksPage'
import TrainingModulesPage from './pages/Training-modulesPage'
import TrainingAssignmentsPage from './pages/Training-assignmentsPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/employees" />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/training-modules" element={<TrainingModulesPage />} />
          <Route path="/training-assignments" element={<TrainingAssignmentsPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}