import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import TodosPage from './pages/TodosPage'
import CategoriesPage from './pages/CategoriesPage'

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/todos" />} />
          <Route path="/todos" element={<TodosPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/stats" element={<DashboardPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}