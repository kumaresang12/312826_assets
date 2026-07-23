import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, GraduationCap, ClipboardCheck, TrendingUp, ArrowRight } from 'lucide-react';
import { getStudents, getClasses, getClassAttendanceReport } from '../api-client';
import type { User, Class, ClassAttendanceReport } from '../types';

interface DashboardPageProps {
  user: User;
}

export function DashboardPage({ user }: DashboardPageProps) {
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalClasses, setTotalClasses] = useState(0);
  const [classes, setClasses] = useState<Class[]>([]);
  const [todayStats, setTodayStats] = useState({
    present: 0,
    absent: 0,
    late: 0,
    percentage: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch students
        const studentsResponse = await getStudents({ is_active: true });
        setTotalStudents(studentsResponse.total);

        // Fetch classes
        const classesData = await getClasses(true);
        setClasses(classesData);
        setTotalClasses(classesData.length);

        // Calculate today's attendance (get reports for each class)
        const today = new Date().toISOString().split('T')[0];
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];

        let totalPresent = 0;
        let totalAbsent = 0;
        let totalLate = 0;
        let totalRecords = 0;

        for (const cls of classesData) {
          try {
            const report: ClassAttendanceReport = await getClassAttendanceReport(
              cls.id,
              weekAgo,
              today
            );
            for (const summary of report.student_summaries) {
              totalRecords += summary.total_days;
              totalPresent += summary.present_days;
            }
          } catch (e) {
            // Ignore errors for individual class reports
          }
        }

        totalAbsent = totalRecords - totalPresent;
        const percentage =
          totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

        setTodayStats({
          present: totalPresent,
          absent: totalAbsent,
          late: totalLate,
          percentage,
        });
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      {/* Welcome Section */}
      <div className="card mb-6" style={{ background: 'var(--color-primary-50)', border: 'none' }}>
        <div className="card-body">
          <h2 style={{ color: 'var(--color-primary-700)', marginBottom: 'var(--space-2)' }}>
            Welcome back, {user.name}!
          </h2>
          <p className="text-gray-600">
            {user.role === 'admin'
              ? 'Manage your school attendance system from here.'
              : user.role === 'teacher'
              ? 'Start marking attendance for your classes.'
              : 'View your attendance records.'}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <Users size={24} />
            </div>
          </div>
          <div className="stat-card-value">{totalStudents}</div>
          <div className="stat-card-label">Total Students</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <GraduationCap size={24} />
            </div>
          </div>
          <div className="stat-card-value">{totalClasses}</div>
          <div className="stat-card-label">Active Classes</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <ClipboardCheck size={24} />
            </div>
          </div>
          <div className="stat-card-value">{todayStats.present}</div>
          <div className="stat-card-label">Present This Week</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <TrendingUp size={24} />
            </div>
          </div>
          <div className="stat-card-value">{todayStats.percentage}%</div>
          <div className="stat-card-label">Weekly Attendance Rate</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">Quick Actions</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
            {(user.role === 'admin' || user.role === 'teacher') && (
              <Link to="/attendance" className="btn btn-primary" style={{ justifyContent: 'space-between' }}>
                Mark Attendance
                <ArrowRight size={16} />
              </Link>
            )}
            {user.role === 'admin' && (
              <>
                <Link to="/students" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                  Manage Students
                  <ArrowRight size={16} />
                </Link>
                <Link to="/classes" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                  Manage Classes
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
            <Link to="/reports" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
              View Reports
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* Classes Overview */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Classes Overview</h3>
          {user.role === 'admin' && (
            <Link to="/classes" className="btn btn-secondary btn-sm">
              View All
            </Link>
          )}
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Class Name</th>
                <th>Grade</th>
                <th>Section</th>
                <th>Academic Year</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {classes.slice(0, 5).map((cls) => (
                <tr key={cls.id}>
                  <td className="font-medium">{cls.name}</td>
                  <td>{cls.grade || '-'}</td>
                  <td>{cls.section || '-'}</td>
                  <td>{cls.academic_year}</td>
                  <td>
                    <span className={`badge ${cls.is_active ? 'badge-success' : 'badge-gray'}`}>
                      {cls.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-gray-500">
                    No classes found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
