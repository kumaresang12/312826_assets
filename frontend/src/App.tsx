import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './components/layout/AppLayout';
import AuthLayout from './components/layout/AuthLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import StudentsListPage from './pages/students/StudentsListPage';
import StudentFormPage from './pages/students/StudentFormPage';
import StudentProfilePage from './pages/students/StudentProfilePage';
import StudentImportPage from './pages/students/StudentImportPage';
import TeachersListPage from './pages/teachers/TeachersListPage';
import TeacherFormPage from './pages/teachers/TeacherFormPage';
import TeacherProfilePage from './pages/teachers/TeacherProfilePage';
import ClassesListPage from './pages/classes/ClassesListPage';
import ClassFormPage from './pages/classes/ClassFormPage';
import SubjectsListPage from './pages/subjects/SubjectsListPage';
import SubjectFormPage from './pages/subjects/SubjectFormPage';
import TakeAttendancePage from './pages/attendance/TakeAttendancePage';
import AttendanceHistoryPage from './pages/attendance/AttendanceHistoryPage';
import StudentAttendancePage from './pages/attendance/StudentAttendancePage';
import LeaveListPage from './pages/leave/LeaveListPage';
import LeaveApplicationPage from './pages/leave/LeaveApplicationPage';
import LeavePendingPage from './pages/leave/LeavePendingPage';
import HolidayCalendarPage from './pages/holidays/HolidayCalendarPage';
import TimetableViewPage from './pages/timetable/TimetableViewPage';
import ReportsPage from './pages/reports/ReportsPage';
import SettingsPage from './pages/settings/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';
import './App.css';

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            </Route>
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/students" element={<ProtectedRoute allowedRoles={['admin', 'teacher']}><StudentsListPage /></ProtectedRoute>} />
              <Route path="/students/new" element={<ProtectedRoute allowedRoles={['admin']}><StudentFormPage /></ProtectedRoute>} />
              <Route path="/students/import" element={<ProtectedRoute allowedRoles={['admin']}><StudentImportPage /></ProtectedRoute>} />
              <Route path="/students/:id" element={<ProtectedRoute allowedRoles={['admin', 'teacher']}><StudentProfilePage /></ProtectedRoute>} />
              <Route path="/students/:id/edit" element={<ProtectedRoute allowedRoles={['admin']}><StudentFormPage /></ProtectedRoute>} />
              <Route path="/teachers" element={<ProtectedRoute allowedRoles={['admin']}><TeachersListPage /></ProtectedRoute>} />
              <Route path="/teachers/new" element={<ProtectedRoute allowedRoles={['admin']}><TeacherFormPage /></ProtectedRoute>} />
              <Route path="/teachers/:id" element={<ProtectedRoute allowedRoles={['admin']}><TeacherProfilePage /></ProtectedRoute>} />
              <Route path="/teachers/:id/edit" element={<ProtectedRoute allowedRoles={['admin']}><TeacherFormPage /></ProtectedRoute>} />
              <Route path="/classes" element={<ProtectedRoute allowedRoles={['admin']}><ClassesListPage /></ProtectedRoute>} />
              <Route path="/classes/new" element={<ProtectedRoute allowedRoles={['admin']}><ClassFormPage /></ProtectedRoute>} />
              <Route path="/classes/:id/edit" element={<ProtectedRoute allowedRoles={['admin']}><ClassFormPage /></ProtectedRoute>} />
              <Route path="/subjects" element={<ProtectedRoute allowedRoles={['admin']}><SubjectsListPage /></ProtectedRoute>} />
              <Route path="/subjects/new" element={<ProtectedRoute allowedRoles={['admin']}><SubjectFormPage /></ProtectedRoute>} />
              <Route path="/subjects/:id/edit" element={<ProtectedRoute allowedRoles={['admin']}><SubjectFormPage /></ProtectedRoute>} />
              <Route path="/attendance/take" element={<ProtectedRoute allowedRoles={['teacher']}><TakeAttendancePage /></ProtectedRoute>} />
              <Route path="/attendance/history" element={<ProtectedRoute allowedRoles={['admin', 'teacher']}><AttendanceHistoryPage /></ProtectedRoute>} />
              <Route path="/attendance/student" element={<StudentAttendancePage />} />
              <Route path="/attendance/student/:id" element={<StudentAttendancePage />} />
              <Route path="/leave" element={<LeaveListPage />} />
              <Route path="/leave/apply" element={<ProtectedRoute allowedRoles={['student', 'parent']}><LeaveApplicationPage /></ProtectedRoute>} />
              <Route path="/leave/pending" element={<ProtectedRoute allowedRoles={['admin', 'teacher']}><LeavePendingPage /></ProtectedRoute>} />
              <Route path="/holidays" element={<HolidayCalendarPage />} />
              <Route path="/timetable" element={<TimetableViewPage />} />
              <Route path="/reports" element={<ProtectedRoute allowedRoles={['admin', 'teacher']}><ReportsPage /></ProtectedRoute>} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
