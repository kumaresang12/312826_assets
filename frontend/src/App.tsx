import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ExpensesPage from './pages/ExpensesPage'
import ExpenseDetailPage from './pages/ExpenseDetailPage'
import CategoriesPage from './pages/CategoriesPage'
import GroupsPage from './pages/GroupsPage'
import GroupDetailPage from './pages/GroupDetailPage'
import SettlementsPage from './pages/SettlementsPage'
import { BASE } from './api-client'

function App() {
  const basename = BASE

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="/dashboard" element={<Layout><DashboardPage /></Layout>} />
        <Route path="/expenses" element={<Layout><ExpensesPage /></Layout>} />
        <Route path="/expenses/:id" element={<Layout><ExpenseDetailPage /></Layout>} />
        <Route path="/categories" element={<Layout><CategoriesPage /></Layout>} />
        <Route path="/groups" element={<Layout><GroupsPage /></Layout>} />
        <Route path="/groups/:id" element={<Layout><GroupDetailPage /></Layout>} />
        <Route path="/settlements" element={<Layout><SettlementsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  )
}

export default App