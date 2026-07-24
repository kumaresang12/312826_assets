import { useAuth } from '../contexts/AuthContext';
import { AdminDashboard } from '../components/dashboard/AdminDashboard';
import { TeacherDashboard } from '../components/dashboard/TeacherDashboard';
import { StudentDashboard } from '../components/dashboard/StudentDashboard';
import { ParentDashboard } from '../components/dashboard/ParentDashboard';
import { PageHeader } from '../components/layout/PageHeader';

export function DashboardPage() {
  const { user } = useAuth();

  const getDashboard = () => {
    switch (user?.role) {
      case 'admin':
        return <AdminDashboard />;
      case 'teacher':
        return <TeacherDashboard />;
      case 'student':
        return <StudentDashboard />;
      case 'parent':
        return <ParentDashboard />;
      default:
        return <div>Unknown role</div>;
    }
  };

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.first_name || 'User'}`}
        description={`${user?.role?.charAt(0).toUpperCase()}${user?.role?.slice(1)} Dashboard`}
      />
      {getDashboard()}
    </div>
  );
}
