import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import PlayersPage from './pages/PlayersPage';
import SessionsPage from './pages/SessionsPage';
import LeaderboardsPage from './pages/LeaderboardsPage';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  const basename = BASE;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<Navigate to="/players" />} />
        <Route path="/players" element={<Layout><PlayersPage /></Layout>} />
        <Route path="/sessions" element={<Layout><SessionsPage /></Layout>} />
        <Route path="/leaderboards" element={<Layout><LeaderboardsPage /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}