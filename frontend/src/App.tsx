import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

// Pages
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { StudentsListPage } from './pages/students/StudentsListPage';
import { StudentDetailPage } from './pages/students/StudentDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

import './App.css';

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Protected routes */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <Routes>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<DashboardPage />} />

                        {/* Students */}
                        <Route path="/students" element={<StudentsListPage />} />
                        <Route path="/students/new" element={<PlaceholderPage title="Add Student" description="Create a new student record" />} />
                        <Route path="/students/import" element={<PlaceholderPage title="Import Students" description="Bulk import students from file" />} />
                        <Route path="/students/:id" element={<StudentDetailPage />} />
                        <Route path="/students/:id/edit" element={<PlaceholderPage title="Edit Student" description="Update student information" />} />

                        {/* Teachers */}
                        <Route path="/teachers" element={<PlaceholderPage title="Teachers" description="Manage teacher records" />} />
                        <Route path="/teachers/new" element={<PlaceholderPage title="Add Teacher" description="Create a new teacher record" />} />
                        <Route path="/teachers/:id" element={<PlaceholderPage title="Teacher Details" description="View teacher information" />} />
                        <Route path="/teachers/:id/edit" element={<PlaceholderPage title="Edit Teacher" description="Update teacher information" />} />

                        {/* Classes */}
                        <Route path="/classes" element={<PlaceholderPage title="Classes" description="Manage class structure" />} />
                        <Route path="/classes/new" element={<PlaceholderPage title="Add Class" description="Create a new class" />} />
                        <Route path="/classes/:id" element={<PlaceholderPage title="Class Details" description="View class information" />} />
                        <Route path="/classes/:id/edit" element={<PlaceholderPage title="Edit Class" description="Update class information" />} />

                        {/* Subjects */}
                        <Route path="/subjects" element={<PlaceholderPage title="Subjects" description="Manage academic subjects" />} />
                        <Route path="/subjects/new" element={<PlaceholderPage title="Add Subject" description="Create a new subject" />} />
                        <Route path="/subjects/:id" element={<PlaceholderPage title="Subject Details" description="View subject information" />} />
                        <Route path="/subjects/:id/edit" element={<PlaceholderPage title="Edit Subject" description="Update subject information" />} />

                        {/* Attendance */}
                        <Route path="/attendance" element={<PlaceholderPage title="Attendance" description="View attendance records" />} />
                        <Route path="/attendance/mark" element={<PlaceholderPage title="Mark Attendance" description="Take attendance for a class" />} />
                        <Route path="/attendance/history" element={<PlaceholderPage title="Attendance History" description="View past attendance records" />} />

                        {/* Timetable */}
                        <Route path="/timetable" element={<PlaceholderPage title="Timetable" description="View class schedules" />} />
                        <Route path="/timetable/manage" element={<PlaceholderPage title="Manage Timetable" description="Configure class timetables" />} />

                        {/* Leaves */}
                        <Route path="/leaves" element={<PlaceholderPage title="Leave Requests" description="Manage leave applications" />} />
                        <Route path="/leaves/new" element={<PlaceholderPage title="Apply for Leave" description="Submit a new leave request" />} />
                        <Route path="/leaves/pending" element={<PlaceholderPage title="Pending Leaves" description="Approve or reject leave requests" />} />
                        <Route path="/leaves/:id" element={<PlaceholderPage title="Leave Details" description="View leave request details" />} />

                        {/* Holidays */}
                        <Route path="/holidays" element={<PlaceholderPage title="Holidays" description="View holiday calendar" />} />
                        <Route path="/holidays/manage" element={<PlaceholderPage title="Manage Holidays" description="Configure holidays" />} />

                        {/* Calendar */}
                        <Route path="/calendar" element={<PlaceholderPage title="Academic Calendar" description="View academic events and schedules" />} />
                        <Route path="/calendar/manage" element={<PlaceholderPage title="Manage Calendar" description="Configure calendar events" />} />

                        {/* Reports */}
                        <Route path="/reports" element={<PlaceholderPage title="Reports" description="Generate attendance reports" />} />
                        <Route path="/reports/student/:id" element={<PlaceholderPage title="Student Report" description="Individual student attendance report" />} />
                        <Route path="/reports/class/:id" element={<PlaceholderPage title="Class Report" description="Class-wise attendance report" />} />
                        <Route path="/reports/school" element={<PlaceholderPage title="School Report" description="School-wide attendance report" />} />
                        <Route path="/reports/low-attendance" element={<PlaceholderPage title="Low Attendance" description="Students with low attendance" />} />
                        <Route path="/reports/consecutive-absence" element={<PlaceholderPage title="Consecutive Absence" description="Students with consecutive absences" />} />

                        {/* Notifications */}
                        <Route path="/notifications" element={<PlaceholderPage title="Notifications" description="View your notifications" />} />

                        {/* Settings */}
                        <Route path="/settings" element={<PlaceholderPage title="Settings" description="System configuration" />} />
                        <Route path="/settings/school" element={<PlaceholderPage title="School Settings" description="Configure school information" />} />
                        <Route path="/settings/attendance" element={<PlaceholderPage title="Attendance Settings" description="Configure attendance rules" />} />
                        <Route path="/settings/users" element={<PlaceholderPage title="User Management" description="Manage system users" />} />

                        {/* Profile */}
                        <Route path="/profile" element={<PlaceholderPage title="Profile" description="View and edit your profile" />} />
                        <Route path="/profile/change-password" element={<PlaceholderPage title="Change Password" description="Update your password" />} />

                        {/* Search */}
                        <Route path="/search" element={<PlaceholderPage title="Search Results" description="Search across the system" />} />

                        {/* 404 */}
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
