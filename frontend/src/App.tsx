import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import CoursesPage from './pages/CoursesPage'
import CartPage from './pages/CartPage'
import ItemsPage from './pages/ItemsPage'
import SubmitPage from './pages/SubmitPage'
import EnrollmentsPage from './pages/EnrollmentsPage'
import ReviewPage from './pages/ReviewPage'
import CohortsPage from './pages/CohortsPage'
import CohortPage from './pages/CohortPage'
import UsersPage from './pages/UsersPage'
import './App.css'

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/enrollment-status" element={<ItemsPage />} />
              <Route path="/submit-enrollment" element={<SubmitPage />} />
              <Route path="/enrollments" element={<EnrollmentsPage />} />
              <Route path="/faculty-review" element={<ReviewPage />} />
              <Route path="/admin-cohorts" element={<CohortsPage />} />
              <Route path="/admin-cohorts/:id" element={<CohortPage />} />
              <Route path="/admin-users" element={<UsersPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App