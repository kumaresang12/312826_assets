import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { StudentsListPage } from './pages/StudentsListPage';
import { StudentDetailPage } from './pages/StudentDetailPage';
import { TeachersListPage } from './pages/TeachersListPage';
import { TeacherDetailPage } from './pages/TeacherDetailPage';
import { ClassesPage } from './pages/ClassesPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { AttendanceMarkingPage } from './pages/AttendanceMarkingPage';
import { AttendanceHistoryPage } from './pages/AttendanceHistoryPage';
import { LeavesListPage } from './pages/LeavesListPage';
import { LeaveApplyPage } from './pages/LeaveApplyPage';
import { ReportsPage } from './pages/ReportsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import './App.css';

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="students" element={<StudentsListPage />} />
          <Route path="students/:id" element={<StudentDetailPage />} />
          <Route path="teachers" element={<TeachersListPage />} />
          <Route path="teachers/:id" element={<TeacherDetailPage />} />
          <Route path="classes" element={<ClassesPage />} />
          <Route path="subjects" element={<SubjectsPage />} />
          <Route path="attendance" element={<AttendanceMarkingPage />} />
          <Route path="attendance/history" element={<AttendanceHistoryPage />} />
          <Route path="leaves" element={<LeavesListPage />} />
          <Route path="leaves/apply" element={<LeaveApplyPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
