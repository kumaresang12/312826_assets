import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import CoursesPage from './pages/CoursesPage';
import ModulesPage from './pages/ModulesPage';
import LessonsPage from './pages/LessonsPage';
import UsersPage from './pages/UsersPage';

const basename = import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  return (
    <BrowserRouter basename={basename}>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/courses" />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/lessons" element={<LessonsPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;