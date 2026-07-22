import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentListPage from './pages/StudentListPage';
import StudentFormPage from './pages/StudentFormPage';
import StudentProfilePage from './pages/StudentProfilePage';
import TeacherListPage from './pages/TeacherListPage';
import TeacherFormPage from './pages/TeacherFormPage';
import ClassListPage from './pages/ClassListPage';
import ClassFormPage from './pages/ClassFormPage';
import SubjectListPage from './pages/SubjectListPage';
import SubjectFormPage from './pages/SubjectFormPage';
import TakeAttendancePage from './pages/TakeAttendancePage';
import AttendanceListPage from './pages/AttendanceListPage';
import HolidayListPage from './pages/HolidayListPage';
import HolidayFormPage from './pages/HolidayFormPage';
import LeaveListPage from './pages/LeaveListPage';
import LeaveApplyPage from './pages/LeaveApplyPage';
import TimetablePage from './pages/TimetablePage';
import MyAttendancePage from './pages/MyAttendancePage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import SettingsPage from './pages/SettingsPage';
import ProfilePage from './pages/ProfilePage';
import './App.css';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={BASE}>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected Routes */}
            <Route path="/" element={<AppLayout />}>
              <Route index element={<DashboardPage />} />

              {/* Students */}
              <Route path="students" element={<StudentListPage />} />
              <Route path="students/new" element={<StudentFormPage />} />
              <Route path="students/:id" element={<StudentProfilePage />} />
              <Route path="students/:id/edit" element={<StudentFormPage />} />

              {/* Teachers */}
              <Route path="teachers" element={<TeacherListPage />} />
              <Route path="teachers/new" element={<TeacherFormPage />} />
              <Route path="teachers/:id" element={<TeacherFormPage />} />
              <Route path="teachers/:id/edit" element={<TeacherFormPage />} />

              {/* Classes */}
              <Route path="classes" element={<ClassListPage />} />
              <Route path="classes/new" element={<ClassFormPage />} />
              <Route path="classes/:id" element={<ClassListPage />} />
              <Route path="classes/:id/edit" element={<ClassFormPage />} />

              {/* Subjects */}
              <Route path="subjects" element={<SubjectListPage />} />
              <Route path="subjects/new" element={<SubjectFormPage />} />
              <Route path="subjects/:id/edit" element={<SubjectFormPage />} />

              {/* Attendance */}
              <Route path="attendance" element={<AttendanceListPage />} />
              <Route path="attendance/take" element={<TakeAttendancePage />} />
              <Route path="attendance/:id" element={<AttendanceListPage />} />
              <Route path="my-attendance" element={<MyAttendancePage />} />

              {/* Timetable */}
              <Route path="timetable" element={<TimetablePage />} />

              {/* Holidays */}
              <Route path="holidays" element={<HolidayListPage />} />
              <Route path="holidays/new" element={<HolidayFormPage />} />
              <Route path="holidays/:id/edit" element={<HolidayFormPage />} />

              {/* Leaves */}
              <Route path="leaves" element={<LeaveListPage />} />
              <Route path="leaves/apply" element={<LeaveApplyPage />} />

              {/* Reports */}
              <Route path="reports" element={<ReportsPage />} />
              <Route path="reports/student/:id" element={<ReportsPage />} />
              <Route path="reports/class/:id" element={<ReportsPage />} />
              <Route path="reports/consecutive-absences" element={<ReportsPage />} />

              {/* Notifications */}
              <Route path="notifications" element={<NotificationsPage />} />

              {/* Settings */}
              <Route path="settings" element={<SettingsPage />} />

              {/* Profile */}
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
