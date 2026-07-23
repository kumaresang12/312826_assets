import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  Users,
  CheckCircle,
  Clock,
  Calendar,
  FileText,
} from 'lucide-react';
import { apiClient } from '../../api-client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/common/Card';
import type { Class, Subject, AttendanceRecord, Leave } from '../../types';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [classesRes, subjectsRes, attendanceRes, leavesRes] = await Promise.all([
          apiClient.getClasses(),
          apiClient.getSubjects(),
          apiClient.getAttendanceHistory(),
          apiClient.getLeaves({ status: 'pending' }),
        ]);
        setClasses(classesRes);
        setSubjects(subjectsRes);
        setRecentAttendance(attendanceRes.slice(0, 5));
        setPendingLeaves(leavesRes.slice(0, 5));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = recentAttendance.filter(a => a.date === today);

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
      <PageHeader title={`Welcome, ${user?.name || 'Teacher'}`} />

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">My Classes</span>
            <div className="stat-card-icon primary">
              <Users size={20} />
            </div>
          </div>
          <div className="stat-card-value">{classes.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Subjects</span>
            <div className="stat-card-icon success">
              <FileText size={20} />
            </div>
          </div>
          <div className="stat-card-value">{subjects.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Today's Records</span>
            <div className="stat-card-icon primary">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{todayAttendance.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Pending Leaves</span>
            <div className="stat-card-icon warning">
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card-value">{pendingLeaves.length}</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <Card>
          <CardHeader title="Quick Actions" />
          <div className="quick-actions">
            <Link to="/attendance/take" className="quick-action">
              <div className="quick-action-icon">
                <ClipboardCheck size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Take Attendance</div>
                <div className="quick-action-desc">Mark today's attendance</div>
              </div>
            </Link>
            <Link to="/attendance/history" className="quick-action">
              <div className="quick-action-icon">
                <FileText size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">View History</div>
                <div className="quick-action-desc">Past attendance records</div>
              </div>
            </Link>
            <Link to="/students" className="quick-action">
              <div className="quick-action-icon">
                <Users size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Student List</div>
                <div className="quick-action-desc">View all students</div>
              </div>
            </Link>
            <Link to="/timetable" className="quick-action">
              <div className="quick-action-icon">
                <Calendar size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">My Timetable</div>
                <div className="quick-action-desc">View schedule</div>
              </div>
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Pending Leave Requests"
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
              {pendingLeaves.map((leave) => (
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
                      {leave.type} • {leave.start_date}
                    </div>
                  </div>
                  <span className="badge badge-warning">Review</span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
