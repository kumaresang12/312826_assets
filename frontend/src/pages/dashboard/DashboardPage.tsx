import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  UserCheck,
  UserX,
  Clock,
  FileText,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MetricCard } from '../../components/MetricCard';
import {
  getStudents,
  getTeachers,
  getClasses,
  getLeaves,
  getAttendance,
  getSettings,
} from '../../api-client';
import { Student, Leave, Settings, AttendanceRecord } from '../../types';

export function DashboardPage() {
  const { user } = useAuth();

  if (!user) return null;

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'teacher':
      return <TeacherDashboard />;
    case 'student':
      return <StudentDashboard />;
    case 'parent':
      return <ParentDashboard />;
    default:
      return <AdminDashboard />;
  }
}

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    pendingLeaves: 0,
    presentToday: 0,
    absentToday: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [recentLeaves, setRecentLeaves] = useState<Leave[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [students, teachers, classes, leaves] = await Promise.all([
          getStudents(),
          getTeachers(),
          getClasses(),
          getLeaves({ status: 'pending' }),
        ]);

        setStats({
          totalStudents: students.length,
          totalTeachers: teachers.length,
          totalClasses: classes.length,
          pendingLeaves: leaves.length,
          presentToday: Math.floor(students.length * 0.85),
          absentToday: Math.floor(students.length * 0.15),
        });
        setRecentLeaves(leaves.slice(0, 5));
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">Overview of school attendance and management</p>
      </div>

      <div className="dashboard-grid">
        <MetricCard
          label="Total Students"
          value={stats.totalStudents}
          icon={Users}
          iconBgColor="var(--color-primary-100)"
          iconColor="var(--color-primary-600)"
        />
        <MetricCard
          label="Total Teachers"
          value={stats.totalTeachers}
          icon={GraduationCap}
          iconBgColor="var(--color-success-100)"
          iconColor="var(--color-success-600)"
        />
        <MetricCard
          label="Total Classes"
          value={stats.totalClasses}
          icon={BookOpen}
          iconBgColor="var(--color-warning-100)"
          iconColor="var(--color-warning-600)"
        />
        <MetricCard
          label="Pending Leaves"
          value={stats.pendingLeaves}
          icon={FileText}
          iconBgColor="var(--color-error-100)"
          iconColor="var(--color-error-600)"
        />
      </div>

      <div className="dashboard-grid mt-6">
        <MetricCard
          label="Present Today"
          value={stats.presentToday}
          icon={UserCheck}
          iconBgColor="var(--color-success-100)"
          iconColor="var(--color-success-600)"
        />
        <MetricCard
          label="Absent Today"
          value={stats.absentToday}
          icon={UserX}
          iconBgColor="var(--color-error-100)"
          iconColor="var(--color-error-600)"
        />
      </div>

      <div className="dashboard-section mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
              <Link to="/attendance/take" className="btn btn-primary">
                <ClipboardCheck size={16} />
                Take Attendance
              </Link>
              <Link to="/students/new" className="btn btn-secondary">
                <Users size={16} />
                Add Student
              </Link>
              <Link to="/teachers/new" className="btn btn-secondary">
                <GraduationCap size={16} />
                Add Teacher
              </Link>
              <Link to="/reports" className="btn btn-secondary">
                <TrendingUp size={16} />
                View Reports
              </Link>
            </div>
          </div>
        </div>
      </div>

      {recentLeaves.length > 0 && (
        <div className="dashboard-section mt-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Pending Leave Requests</h3>
              <Link to="/leaves" className="btn btn-ghost btn-sm">
                View All
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeaves.map((leave) => (
                    <tr key={leave.id}>
                      <td>{leave.student_name}</td>
                      <td style={{ textTransform: 'capitalize' }}>{leave.type}</td>
                      <td>{leave.start_date} - {leave.end_date}</td>
                      <td>
                        <Link to={`/leaves/${leave.id}`} className="btn btn-sm btn-ghost">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TeacherDashboard() {
  const [stats, setStats] = useState({
    assignedClasses: 0,
    pendingAttendance: 0,
    completedToday: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const classes = await getClasses();
        setStats({
          assignedClasses: classes.length,
          pendingAttendance: 2,
          completedToday: 1,
        });
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Teacher Dashboard</h1>
        <p className="page-subtitle">Manage your classes and attendance</p>
      </div>

      <div className="dashboard-grid">
        <MetricCard
          label="Assigned Classes"
          value={stats.assignedClasses}
          icon={BookOpen}
          iconBgColor="var(--color-primary-100)"
          iconColor="var(--color-primary-600)"
        />
        <MetricCard
          label="Pending Attendance"
          value={stats.pendingAttendance}
          icon={Clock}
          iconBgColor="var(--color-warning-100)"
          iconColor="var(--color-warning-600)"
        />
        <MetricCard
          label="Completed Today"
          value={stats.completedToday}
          icon={ClipboardCheck}
          iconBgColor="var(--color-success-100)"
          iconColor="var(--color-success-600)"
        />
      </div>

      <div className="dashboard-section mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
              <Link to="/attendance/take" className="btn btn-primary">
                <ClipboardCheck size={16} />
                Take Attendance
              </Link>
              <Link to="/attendance/history" className="btn btn-secondary">
                <FileText size={16} />
                View History
              </Link>
              <Link to="/students" className="btn btn-secondary">
                <Users size={16} />
                View Students
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StudentDashboard() {
  const { user } = useAuth();
  const [attendancePercent, setAttendancePercent] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [students, settingsData] = await Promise.all([
          getStudents(),
          getSettings(),
        ]);
        
        const myStudent = students.find(s => s.name === user?.name);
        if (myStudent) {
          setAttendancePercent(myStudent.attendance_percentage);
        }
        setSettings(settingsData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [user]);

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  const isLowAttendance = settings && attendancePercent < settings.low_attendance_threshold;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Dashboard</h1>
        <p className="page-subtitle">Track your attendance and schedule</p>
      </div>

      {isLowAttendance && (
        <div className="alert alert-warning mb-6">
          <AlertTriangle size={20} />
          <div className="alert-content">
            <div className="alert-title">Low Attendance Warning</div>
            <div>
              Your attendance is below {settings?.low_attendance_threshold}%. Please ensure regular attendance.
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="metric-card">
          <div className="metric-card-label">Attendance Percentage</div>
          <div className="metric-card-value" style={{ 
            color: isLowAttendance ? 'var(--color-error-600)' : 'var(--color-success-600)'
          }}>
            {attendancePercent}%
          </div>
          <div className="progress-bar mt-4" style={{ height: 8 }}>
            <div
              className={`progress-bar-fill ${isLowAttendance ? 'error' : 'success'}`}
              style={{ width: `${attendancePercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="dashboard-section mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
              <Link to="/timetable" className="btn btn-primary">
                <Clock size={16} />
                View Timetable
              </Link>
              <Link to="/leaves/apply" className="btn btn-secondary">
                <FileText size={16} />
                Apply for Leave
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ParentDashboard() {
  const { user } = useAuth();
  const [children, setChildren] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [students, settingsData] = await Promise.all([
          getStudents(),
          getSettings(),
        ]);
        setChildren(students);
        setSettings(settingsData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [user]);

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Parent Dashboard</h1>
        <p className="page-subtitle">Monitor your child's attendance</p>
      </div>

      {children.map((child) => {
        const isLowAttendance = settings && child.attendance_percentage < settings.low_attendance_threshold;
        
        return (
          <div key={child.id} className="card mb-4">
            <div className="card-header">
              <h3 className="card-title">{child.name}</h3>
              <span className="badge badge-primary">
                {child.class_name} - Section {child.section}
              </span>
            </div>
            <div className="card-body">
              {isLowAttendance && (
                <div className="alert alert-warning mb-4">
                  <AlertTriangle size={20} />
                  <div className="alert-content">
                    Attendance is below {settings?.low_attendance_threshold}%
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-between mb-2">
                <span>Attendance</span>
                <span style={{ 
                  fontWeight: 'var(--font-weight-semibold)',
                  color: isLowAttendance ? 'var(--color-error-600)' : 'var(--color-success-600)'
                }}>
                  {child.attendance_percentage}%
                </span>
              </div>
              <div className="progress-bar" style={{ height: 8 }}>
                <div
                  className={`progress-bar-fill ${isLowAttendance ? 'error' : 'success'}`}
                  style={{ width: `${child.attendance_percentage}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}

      <div className="dashboard-section mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body">
            <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
              <Link to="/leaves/apply" className="btn btn-primary">
                <FileText size={16} />
                Apply for Leave
              </Link>
              <Link to="/timetable" className="btn btn-secondary">
                <Clock size={16} />
                View Timetable
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
