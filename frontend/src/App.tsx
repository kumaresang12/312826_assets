import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import EmployeesPage from './pages/EmployeesPage'
import TrainingCoursesPage from './pages/TrainingCoursesPage'
import AssignmentsPage from './pages/AssignmentsPage'
import AssignmentRulesPage from './pages/AssignmentRulesPage'
import EmployeeDetailPage from './pages/EmployeeDetailPage'
import TrainingCourseDetailPage from './pages/TrainingCourseDetailPage'
import AssignmentDetailPage from './pages/AssignmentDetailPage'

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')
const basename = BASE

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/employees" element={<Layout><EmployeesPage /></Layout>} />
        <Route path="/employees/:id" element={<Layout><EmployeeDetailPage /></Layout>} />
        <Route path="/training-courses" element={<Layout><TrainingCoursesPage /></Layout>} />
        <Route path="/training-courses/:id" element={<Layout><TrainingCourseDetailPage /></Layout>} />
        <Route path="/assignments" element={<Layout><AssignmentsPage /></Layout>} />
        <Route path="/assignments/:id" element={<Layout><AssignmentDetailPage /></Layout>} />
        <Route path="/assignment-rules" element={<Layout><AssignmentRulesPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App