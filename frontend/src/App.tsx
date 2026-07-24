import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Loading } from './components/ui/Spinner';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { VerifyOTPPage } from './pages/auth/VerifyOTPPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

// Main Pages
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';

// Student Pages
import { StudentListPage } from './pages/students/StudentListPage';
import { StudentFormPage } from './pages/students/StudentFormPage';
import { StudentDetailPage } from './pages/students/StudentDetailPage';

// Teacher Pages
import { TeacherListPage } from './pages/teachers/TeacherListPage';
import { TeacherFormPage } from './pages/teachers/TeacherFormPage';
import { TeacherDetailPage } from './pages/teachers/TeacherDetailPage';

// Parent Pages
import { ParentListPage } from './pages/parents/ParentListPage';
import { ParentFormPage } from './pages/parents/ParentFormPage';
import { ParentDetailPage } from './pages/parents/ParentDetailPage';

// Class Pages
import { ClassListPage } from './pages/classes/ClassListPage';
import { ClassFormPage } from './pages/classes/ClassFormPage';

// Subject Pages
import { SubjectListPage } from './pages/subjects/SubjectListPage';
import { SubjectFormPage } from './pages/subjects/SubjectFormPage';

// Timetable Pages
import { TimetablePage } from './pages/timetable/TimetablePage';

// Attendance Pages
import { AttendanceListPage } from './pages/attendance/AttendanceListPage';
import { AttendanceMarkPage } from './pages/attendance/AttendanceMarkPage';

// Leave Pages
import { LeaveListPage } from './pages/leave/LeaveListPage';
import { LeaveApplicationPage } from './pages/leave/LeaveApplicationPage';

// Report Pages
import { ReportsPage } from './pages/reports/ReportsPage';

// Other Pages
import { CalendarPage } from './pages/calendar/CalendarPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { AnnouncementsPage } from './pages/announcements/AnnouncementsPage';
import { SettingsPage } from './pages/settings/SettingsPage';

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loading text="Loading application..." />;
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={!isAuthenticated ? <LoginPage /> : <Navigate to="/" replace />} />
      <Route path="/register" element={!isAuthenticated ? <RegisterPage /> : <Navigate to="/" replace />} />
      <Route path="/verify-otp" element={<VerifyOTPPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <AppLayout>
            <DashboardPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/profile" element={
        <ProtectedRoute>
          <AppLayout>
            <ProfilePage />
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/change-password" element={
        <ProtectedRoute>
          <AppLayout>
            <ChangePasswordPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Student Routes */}
      <Route path="/students" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <StudentListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/students/new" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <StudentFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/students/:id" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <StudentDetailPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/students/:id/edit" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <StudentFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Teacher Routes */}
      <Route path="/teachers" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <TeacherListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/teachers/new" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <TeacherFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/teachers/:id" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <TeacherDetailPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/teachers/:id/edit" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <TeacherFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Parent Routes */}
      <Route path="/parents" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ParentListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/parents/new" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ParentFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/parents/:id" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ParentDetailPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/parents/:id/edit" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ParentFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Class Routes */}
      <Route path="/classes" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ClassListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/classes/new" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ClassFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/classes/:id" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ClassListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/classes/:id/edit" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <ClassFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Subject Routes */}
      <Route path="/subjects" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <SubjectListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/subjects/new" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <SubjectFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/subjects/:id/edit" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <SubjectFormPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Timetable Routes */}
      <Route path="/timetable" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <TimetablePage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Attendance Routes */}
      <Route path="/attendance" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <AttendanceListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/attendance/mark" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <AttendanceMarkPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/attendance/mark/:classId/:sectionId" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <AttendanceMarkPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/attendance/student/:id" element={
        <ProtectedRoute>
          <AppLayout>
            <StudentDetailPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Leave Routes */}
      <Route path="/leave" element={
        <ProtectedRoute>
          <AppLayout>
            <LeaveListPage />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/leave/apply" element={
        <ProtectedRoute roles={['student', 'teacher']}>
          <AppLayout>
            <LeaveApplicationPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Reports Routes */}
      <Route path="/reports" element={
        <ProtectedRoute roles={['admin', 'teacher']}>
          <AppLayout>
            <ReportsPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Calendar Route */}
      <Route path="/calendar" element={
        <ProtectedRoute>
          <AppLayout>
            <CalendarPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Notifications Route */}
      <Route path="/notifications" element={
        <ProtectedRoute>
          <AppLayout>
            <NotificationsPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Announcements Route */}
      <Route path="/announcements" element={
        <ProtectedRoute>
          <AppLayout>
            <AnnouncementsPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Settings Route */}
      <Route path="/settings" element={
        <ProtectedRoute roles={['admin']}>
          <AppLayout>
            <SettingsPage />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Catch all - redirect to dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
