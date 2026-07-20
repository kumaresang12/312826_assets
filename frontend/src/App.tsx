import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import PatientsPage from './pages/PatientsPage';
import AppointmentsPage from './pages/AppointmentsPage';
import StaffPage from './pages/StaffPage';
import LabResultsPage from './pages/LabResultsPage';
import './App.css';

function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/patients" />} />
        <Route path="/patients" element={<Layout><PatientsPage /></Layout>} />
        <Route path="/appointments" element={<Layout><AppointmentsPage /></Layout>} />
        <Route path="/staff" element={<Layout><StaffPage /></Layout>} />
        <Route path="/lab-results" element={<Layout><LabResultsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;