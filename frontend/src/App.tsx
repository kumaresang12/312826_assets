import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProjectsPage from './pages/ProjectsPage'
import ComponentsPage from './pages/ComponentsPage'
import TestSuitesPage from './pages/TestSuitesPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/projects" />} />
        <Route path="/*" element={
          <Layout>
            <Routes>
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/components" element={<ComponentsPage />} />
              <Route path="/test-suites" element={<TestSuitesPage />} />
            </Routes>
          </Layout>
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App