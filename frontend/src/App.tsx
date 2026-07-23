import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppLayout } from './components/AppLayout';
import './App.css';

// Auth pages
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Dashboard
import { DashboardPage } from './pages/dashboard/DashboardPage';

// Student pages
import { StudentListPage } from './pages/students/StudentListPage';
import { StudentFormPage } from './pages/students/StudentFormPage';
import { StudentProfilePage } from './pages/students/StudentProfilePage';
import { StudentImportPage } from './pages/students/StudentImportPage';

// Teacher pages
import { TeacherListPage } from './pages/teachers/TeacherListPage';
import { TeacherFormPage } from './pages/teachers/TeacherFormPage';
import { TeacherProfilePage } from './pages/teachers/TeacherProfilePage';

// Class pages
import { ClassListPage } from './pages/classes/ClassListPage';
import { ClassFormPage } from './pages/classes/ClassFormPage';

// Subject pages
import { SubjectListPage } from './pages/subjects/SubjectListPage';
import { SubjectFormPage } from './pages/subjects/SubjectFormPage';

// Attendance pages
import { TakeAttendancePage } from './pages/attendance/TakeAttendancePage';
import { AttendanceHistoryPage } from './pages/attendance/AttendanceHistoryPage';
import { AttendanceDetailPage } from './pages/attendance/AttendanceDetailPage';

// Timetable pages
import { TimetablePage } from './pages/timetable/TimetablePage';

// Holiday pages
import { HolidayListPage } from './pages/holidays/HolidayListPage';
import { HolidayFormPage } from './pages/holidays/HolidayFormPage';

// Leave pages
import { LeaveListPage } from './pages/leaves/LeaveListPage';
import { LeaveApplyPage } from './pages/leaves/LeaveApplyPage';
import { LeaveDetailPage } from './pages/leaves/LeaveDetailPage';

// Report pages
import { ReportsPage } from './pages/reports/ReportsPage';

// Notification pages
import { NotificationsPage } from './pages/notifications/NotificationsPage';

// Settings pages
import { SettingsPage } from './pages/settings/SettingsPage';

// Profile pages
import { ProfilePage } from './pages/profile/ProfilePage';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />

      {/* Dashboard */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      {/* Students */}
      <Route
        path="/students"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <StudentListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/import"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentImportPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/:id"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <StudentProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/students/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StudentFormPage />
          </ProtectedRoute>
        }
      />

      {/* Teachers */}
      <Route
        path="/teachers"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers/:id"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teachers/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <TeacherFormPage />
          </ProtectedRoute>
        }
      />

      {/* Classes */}
      <Route
        path="/classes"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/classes/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/classes/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ClassFormPage />
          </ProtectedRoute>
        }
      />

      {/* Subjects */}
      <Route
        path="/subjects"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/subjects/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/subjects/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SubjectFormPage />
          </ProtectedRoute>
        }
      />

      {/* Attendance */}
      <Route
        path="/attendance/take"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <TakeAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendance/history"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <AttendanceHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/attendance/:id"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <AttendanceDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Timetable */}
      <Route
        path="/timetable"
        element={
          <ProtectedRoute>
            <TimetablePage />
          </ProtectedRoute>
        }
      />

      {/* Holidays */}
      <Route
        path="/holidays"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/holidays/new"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/holidays/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HolidayFormPage />
          </ProtectedRoute>
        }
      />

      {/* Leaves */}
      <Route
        path="/leaves"
        element={
          <ProtectedRoute>
            <LeaveListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leaves/apply"
        element={
          <ProtectedRoute allowedRoles={['student', 'parent']}>
            <LeaveApplyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leaves/:id"
        element={
          <ProtectedRoute>
            <LeaveDetailPage />
          </ProtectedRoute>
        }
      />

      {/* Reports */}
      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Notifications */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />

      {/* Settings */}
      <Route
        path="/settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Profile */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter basename={BASE}>
      <AuthProvider>
        <NotificationProvider>
          <AppRoutes />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
