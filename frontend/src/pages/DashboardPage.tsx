import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  GraduationCap,
  ClipboardList,
  AlertTriangle,
  TrendingUp,
  Calendar,
  Clock,
  FileText,
  CheckCircle,
  ArrowRight,
} from 'lucide-react';
import { getStudents, getTeachers, getClasses, getLeaves } from '../api-client';
import { Class, Leave } from '../types';

export default function DashboardPage() {
  const { user } = useAuth();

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
}

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    pendingLeaves: 0,
    avgAttendance: 0,
  });
  const [recentLeaves, setRecentLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [studentsRes, teachersRes, classesRes, leavesRes] = await Promise.all([
        getStudents({ page_size: 1 }),
        getTeachers({ page: 1 }),
        getClasses(),
        getLeaves(),
      ]);

      const pendingLeaves = leavesRes.filter((l) => l.status === 'pending');

      setStats({
        totalStudents: studentsRes.total,
        totalTeachers: teachersRes.total,
        totalClasses: classesRes.length,
        pendingLeaves: pendingLeaves.length,
        avgAttendance: 92.5, // Mock for now
      });

      setRecentLeaves(leavesRes.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">Overview of your school attendance system</p>
      </div>

      {/* Metrics */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon metric-icon-primary">
            <Users size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{stats.totalStudents}</div>
            <div className="metric-label">Total Students</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-success">
            <GraduationCap size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{stats.totalTeachers}</div>
            <div className="metric-label">Total Teachers</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-warning">
            <ClipboardList size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{stats.avgAttendance}%</div>
            <div className="metric-label">Avg Attendance</div>
            <div className="metric-change metric-change-positive">
              <TrendingUp size={14} />
              <span>+2.5% from last week</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-danger">
            <AlertTriangle size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{stats.pendingLeaves}</div>
            <div className="metric-label">Pending Leaves</div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
        {/* Quick Actions */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="quick-actions" style={{ gridTemplateColumns: '1fr' }}>
              <Link to="/students/new" className="quick-action-card">
                <div className="quick-action-icon">
                  <Users size={24} />
                </div>
                <div className="quick-action-content">
                  <h4>Add New Student</h4>
                  <p>Register a new student</p>
                </div>
              </Link>
              <Link to="/teachers/new" className="quick-action-card">
                <div className="quick-action-icon">
                  <GraduationCap size={24} />
                </div>
                <div className="quick-action-content">
                  <h4>Add New Teacher</h4>
                  <p>Add faculty member</p>
                </div>
              </Link>
              <Link to="/reports" className="quick-action-card">
                <div className="quick-action-icon">
                  <FileText size={24} />
                </div>
                <div className="quick-action-content">
                  <h4>Generate Reports</h4>
                  <p>View attendance reports</p>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Leave Requests */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Leave Requests</h3>
            <Link to="/leaves" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentLeaves.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                <p>No recent leave requests</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Type</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLeaves.map((leave) => (
                      <tr key={leave.id}>
                        <td>{leave.student_name}</td>
                        <td style={{ textTransform: 'capitalize' }}>{leave.type}</td>
                        <td>
                          <span className={`badge badge-${leave.status === 'pending' ? 'warning' : leave.status === 'approved' ? 'success' : 'danger'}`}>
                            {leave.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TeacherDashboard() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [classesRes, leavesRes] = await Promise.all([
        getClasses(),
        getLeaves({ status: 'pending' }),
      ]);
      setClasses(classesRes);
      setPendingLeaves(leavesRes);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Teacher Dashboard</h1>
        <p className="page-subtitle">{today}</p>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions" style={{ marginBottom: 'var(--space-6)' }}>
        <Link to="/attendance/take" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-success-100)', color: 'var(--color-success-600)' }}>
            <ClipboardList size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Take Attendance</h4>
            <p>Mark today's attendance</p>
          </div>
        </Link>
        <Link to="/students" className="quick-action-card">
          <div className="quick-action-icon">
            <Users size={24} />
          </div>
          <div className="quick-action-content">
            <h4>View Students</h4>
            <p>See student list</p>
          </div>
        </Link>
        <Link to="/leaves" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
            <FileText size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Leave Requests</h4>
            <p>{pendingLeaves.length} pending</p>
          </div>
        </Link>
        <Link to="/timetable" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-gray-100)', color: 'var(--color-gray-600)' }}>
            <Calendar size={24} />
          </div>
          <div className="quick-action-content">
            <h4>My Timetable</h4>
            <p>View schedule</p>
          </div>
        </Link>
      </div>

      {/* Classes Overview */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Your Classes</h3>
        </div>
        <div className="card-body">
          {classes.length === 0 ? (
            <div className="empty-state">
              <p>No classes assigned yet</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-4)' }}>
              {classes.map((cls) => (
                <Link
                  key={cls.id}
                  to={`/classes/${cls.id}`}
                  style={{
                    padding: 'var(--space-4)',
                    backgroundColor: 'var(--color-bg-secondary)',
                    borderRadius: 'var(--radius-lg)',
                    textDecoration: 'none',
                  }}
                >
                  <div style={{ fontWeight: 'var(--font-weight-semibold)', color: 'var(--color-text-primary)' }}>
                    {cls.name}
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {cls.student_count} students • {cls.sections.join(', ')}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StudentDashboard() {
  const [attendance] = useState({ percentage: 92.5, present: 45, total: 48 });
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const leavesRes = await getLeaves();
      setLeaves(leavesRes);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Dashboard</h1>
        <p className="page-subtitle">Track your attendance and leaves</p>
      </div>

      {/* Attendance Stats */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-icon metric-icon-success">
            <CheckCircle size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{attendance.percentage}%</div>
            <div className="metric-label">Overall Attendance</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-primary">
            <Calendar size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{attendance.present}/{attendance.total}</div>
            <div className="metric-label">Days Present</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon metric-icon-warning">
            <Clock size={24} />
          </div>
          <div className="metric-content">
            <div className="metric-value">{leaves.filter((l) => l.status === 'pending').length}</div>
            <div className="metric-label">Pending Leaves</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions" style={{ marginBottom: 'var(--space-6)' }}>
        <Link to="/my-attendance" className="quick-action-card">
          <div className="quick-action-icon">
            <ClipboardList size={24} />
          </div>
          <div className="quick-action-content">
            <h4>View Attendance</h4>
            <p>Check attendance history</p>
          </div>
        </Link>
        <Link to="/leaves/apply" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
            <FileText size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Apply for Leave</h4>
            <p>Submit leave request</p>
          </div>
        </Link>
        <Link to="/timetable" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-gray-100)', color: 'var(--color-gray-600)' }}>
            <Calendar size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Timetable</h4>
            <p>View class schedule</p>
          </div>
        </Link>
      </div>

      {/* Recent Leaves */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">My Leave Requests</h3>
          <Link to="/leaves" className="btn btn-ghost btn-sm">
            View All <ArrowRight size={14} />
          </Link>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {leaves.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <p>No leave requests</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Dates</th>
                    <th>Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.slice(0, 5).map((leave) => (
                    <tr key={leave.id}>
                      <td>{leave.start_date} - {leave.end_date}</td>
                      <td style={{ textTransform: 'capitalize' }}>{leave.type}</td>
                      <td>
                        <span className={`badge badge-${leave.status === 'pending' ? 'warning' : leave.status === 'approved' ? 'success' : 'danger'}`}>
                          {leave.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ParentDashboard() {

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Parent Dashboard</h1>
        <p className="page-subtitle">Monitor your child's attendance</p>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions" style={{ marginBottom: 'var(--space-6)' }}>
        <Link to="/my-attendance" className="quick-action-card">
          <div className="quick-action-icon">
            <ClipboardList size={24} />
          </div>
          <div className="quick-action-content">
            <h4>View Attendance</h4>
            <p>Check child's attendance</p>
          </div>
        </Link>
        <Link to="/leaves/apply" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
            <FileText size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Apply for Leave</h4>
            <p>Request leave for child</p>
          </div>
        </Link>
        <Link to="/timetable" className="quick-action-card">
          <div className="quick-action-icon" style={{ backgroundColor: 'var(--color-gray-100)', color: 'var(--color-gray-600)' }}>
            <Calendar size={24} />
          </div>
          <div className="quick-action-content">
            <h4>Timetable</h4>
            <p>View class schedule</p>
          </div>
        </Link>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <Users size={48} style={{ color: 'var(--color-text-muted)' }} />
            <h3 className="empty-state-title">Child's Attendance Overview</h3>
            <p className="empty-state-description">
              View your child's attendance records, apply for leaves, and monitor their academic progress.
            </p>
            <Link to="/my-attendance" className="btn btn-primary">
              View Attendance Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
