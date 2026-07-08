import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import WavesPage from './pages/WavesPage';
import ComponentsPage from './pages/ComponentsPage';
import ModulesPage from './pages/ModulesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/waves" element={<WavesPage />} />
          <Route path="/components" element={<ComponentsPage />} />
          <Route path="/modules" element={<ModulesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;