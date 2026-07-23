import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  CheckCircle,
  AlertTriangle,
  FileText,
  Calendar,
  Settings,
  TrendingUp,
  TrendingDown,
  School,
} from 'lucide-react';
import { apiClient } from '../../api-client';
import PageHeader from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/common/Card';
import type { Student, Teacher, Leave } from '../../types';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  iconColor: 'primary' | 'success' | 'warning' | 'danger';
  change?: { value: number; positive: boolean };
}

function StatCard({ label, value, icon, iconColor, change }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <div className={`stat-card-icon ${iconColor}`}>{icon}</div>
      </div>
      <div className="stat-card-value">{value}</div>
      {change && (
        <div className={`stat-card-change ${change.positive ? 'positive' : 'negative'}`}>
          {change.positive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{change.positive ? '+' : ''}{change.value}% from last month</span>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsRes, teachersRes, leavesRes] = await Promise.all([
          apiClient.getStudents({ page_size: 100 }),
          apiClient.getTeachers({ page_size: 100 }),
          apiClient.getLeaves({ status: 'pending' }),
        ]);
        setStudents(studentsRes.items);
        setTeachers(teachersRes.items);
        setPendingLeaves(leavesRes);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const averageAttendance = students.length > 0
    ? Math.round(students.reduce((sum, s) => sum + s.attendance_percentage, 0) / students.length)
    : 0;
  const lowAttendanceStudents = students.filter(s => s.attendance_percentage < 75).length;

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner spinner-lg"></div>
        <span>Loading dashboard...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Admin Dashboard" />

      <div className="dashboard-stats">
        <StatCard
          label="Total Students"
          value={totalStudents}
          icon={<GraduationCap size={20} />}
          iconColor="primary"
          change={{ value: 5, positive: true }}
        />
        <StatCard
          label="Total Teachers"
          value={totalTeachers}
          icon={<Users size={20} />}
          iconColor="success"
        />
        <StatCard
          label="Average Attendance"
          value={`${averageAttendance}%`}
          icon={<CheckCircle size={20} />}
          iconColor="success"
          change={{ value: 2, positive: true }}
        />
        <StatCard
          label="Low Attendance"
          value={lowAttendanceStudents}
          icon={<AlertTriangle size={20} />}
          iconColor="warning"
        />
      </div>

      <div className="dashboard-grid">
        <Card>
          <CardHeader title="Quick Actions" subtitle="Common administrative tasks" />
          <div className="quick-actions">
            <Link to="/students/new" className="quick-action">
              <div className="quick-action-icon">
                <GraduationCap size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Add Student</div>
                <div className="quick-action-desc">Register a new student</div>
              </div>
            </Link>
            <Link to="/teachers/new" className="quick-action">
              <div className="quick-action-icon">
                <Users size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Add Teacher</div>
                <div className="quick-action-desc">Add a new teacher</div>
              </div>
            </Link>
            <Link to="/classes/new" className="quick-action">
              <div className="quick-action-icon">
                <School size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Create Class</div>
                <div className="quick-action-desc">Set up a new class</div>
              </div>
            </Link>
            <Link to="/reports" className="quick-action">
              <div className="quick-action-icon">
                <FileText size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">View Reports</div>
                <div className="quick-action-desc">Attendance analytics</div>
              </div>
            </Link>
            <Link to="/holidays/new" className="quick-action">
              <div className="quick-action-icon">
                <Calendar size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Add Holiday</div>
                <div className="quick-action-desc">Mark a holiday</div>
              </div>
            </Link>
            <Link to="/settings" className="quick-action">
              <div className="quick-action-icon">
                <Settings size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Settings</div>
                <div className="quick-action-desc">System configuration</div>
              </div>
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Pending Leave Requests"
            subtitle={`${pendingLeaves.length} requests waiting`}
            actions={
              <Link to="/leaves" className="btn btn-secondary btn-sm">
                View All
              </Link>
            }
          />
          {pendingLeaves.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
              No pending leave requests
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {pendingLeaves.slice(0, 5).map((leave) => (
                <Link
                  key={leave.id}
                  to={`/leaves/${leave.id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 'var(--space-3)',
                    background: 'var(--color-gray-50)',
                    borderRadius: 'var(--radius-lg)',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                      {leave.student_name}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                      {leave.start_date} - {leave.end_date}
                    </div>
                  </div>
                  <span className="badge badge-warning">Pending</span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
