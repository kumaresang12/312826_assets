import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';

// Dashboard
import DashboardPage from './pages/dashboard/DashboardPage';

// Students
import StudentListPage from './pages/students/StudentListPage';
import StudentFormPage from './pages/students/StudentFormPage';
import StudentProfilePage from './pages/students/StudentProfilePage';

// Teachers
import TeacherListPage from './pages/teachers/TeacherListPage';
import TeacherFormPage from './pages/teachers/TeacherFormPage';

// Classes
import ClassListPage from './pages/classes/ClassListPage';
import ClassFormPage from './pages/classes/ClassFormPage';

// Subjects
import SubjectListPage from './pages/subjects/SubjectListPage';
import SubjectFormPage from './pages/subjects/SubjectFormPage';

// Attendance
import TakeAttendancePage from './pages/attendance/TakeAttendancePage';
import AttendanceHistoryPage from './pages/attendance/AttendanceHistoryPage';

// Leaves
import LeaveListPage from './pages/leaves/LeaveListPage';
import LeaveApplyPage from './pages/leaves/LeaveApplyPage';

// Holidays
import HolidayListPage from './pages/holidays/HolidayListPage';
import HolidayFormPage from './pages/holidays/HolidayFormPage';

// Timetable
import TimetablePage from './pages/timetable/TimetablePage';

// Reports
import ReportsPage from './pages/reports/ReportsPage';

// Notifications
import NotificationsPage from './pages/notifications/NotificationsPage';

// Settings
import SettingsPage from './pages/settings/SettingsPage';

// Profile
import ProfilePage from './pages/profile/ProfilePage';

import './App.css';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ minHeight: '100vh' }}>
        <div className="spinner spinner-lg"></div>
        <span>Loading...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />

        {/* Students */}
        <Route path="students" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <StudentListPage />
          </ProtectedRoute>
        } />
        <Route path="students/new" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentFormPage />
          </ProtectedRoute>
        } />
        <Route path="students/:id" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <StudentProfilePage />
          </ProtectedRoute>
        } />
        <Route path="students/:id/edit" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentFormPage />
          </ProtectedRoute>
        } />

        {/* Teachers */}
        <Route path="teachers" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherListPage />
          </ProtectedRoute>
        } />
        <Route path="teachers/new" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherFormPage />
          </ProtectedRoute>
        } />
        <Route path="teachers/:id" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherFormPage />
          </ProtectedRoute>
        } />
        <Route path="teachers/:id/edit" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherFormPage />
          </ProtectedRoute>
        } />

        {/* Classes */}
        <Route path="classes" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassListPage />
          </ProtectedRoute>
        } />
        <Route path="classes/new" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassFormPage />
          </ProtectedRoute>
        } />
        <Route path="classes/:id/edit" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassFormPage />
          </ProtectedRoute>
        } />

        {/* Subjects */}
        <Route path="subjects" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectListPage />
          </ProtectedRoute>
        } />
        <Route path="subjects/new" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectFormPage />
          </ProtectedRoute>
        } />
        <Route path="subjects/:id/edit" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectFormPage />
          </ProtectedRoute>
        } />

        {/* Attendance */}
        <Route path="attendance" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <AttendanceHistoryPage />
          </ProtectedRoute>
        } />
        <Route path="attendance/take" element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <TakeAttendancePage />
          </ProtectedRoute>
        } />
        <Route path="attendance/history" element={<AttendanceHistoryPage />} />

        {/* Leaves */}
        <Route path="leaves" element={<LeaveListPage />} />
        <Route path="leaves/apply" element={
          <ProtectedRoute allowedRoles={['student', 'parent']}>
            <LeaveApplyPage />
          </ProtectedRoute>
        } />

        {/* Holidays */}
        <Route path="holidays" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayListPage />
          </ProtectedRoute>
        } />
        <Route path="holidays/new" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayFormPage />
          </ProtectedRoute>
        } />
        <Route path="holidays/:id/edit" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayFormPage />
          </ProtectedRoute>
        } />

        {/* Timetable */}
        <Route path="timetable" element={<TimetablePage />} />

        {/* Reports */}
        <Route path="reports" element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <ReportsPage />
          </ProtectedRoute>
        } />

        {/* Notifications */}
        <Route path="notifications" element={<NotificationsPage />} />

        {/* Settings */}
        <Route path="settings" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SettingsPage />
          </ProtectedRoute>
        } />

        {/* Profile */}
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={BASE}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
