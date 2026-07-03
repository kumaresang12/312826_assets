import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import RequestsPage from './pages/RequestsPage';
import QuotesPage from './pages/QuotesPage';
import VehiclesPage from './pages/VehiclesPage';
import SearchPage from './pages/SearchPage';
import ImagesPage from './pages/ImagesPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/quotes" element={<QuotesPage />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/images" element={<ImagesPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}