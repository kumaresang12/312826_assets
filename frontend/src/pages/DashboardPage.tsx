import { useAuth } from '../context/AuthContext';
import AdminDashboardView from '../components/dashboard/AdminDashboard';
import TeacherDashboardView from '../components/dashboard/TeacherDashboard';
import StudentDashboardView from '../components/dashboard/StudentDashboard';
import ParentDashboardView from '../components/dashboard/ParentDashboard';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function DashboardPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  switch (user.role) {
    case 'admin':
      return <AdminDashboardView />;
    case 'teacher':
      return <TeacherDashboardView />;
    case 'student':
      return <StudentDashboardView />;
    case 'parent':
      return <ParentDashboardView />;
    default:
      return null;
  }
}
