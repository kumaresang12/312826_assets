import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  FileText,
  Bell,
} from 'lucide-react';
import { apiClient } from '../../api-client';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/layout/PageHeader';
import { Card, CardHeader } from '../../components/common/Card';
import type { AttendanceRecord, Leave, Notification } from '../../types';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [myLeaves, setMyLeaves] = useState<Leave[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [historyRes, leavesRes, notifRes] = await Promise.all([
          apiClient.getAttendanceHistory(),
          apiClient.getLeaves(),
          apiClient.getNotifications(),
        ]);
        setAttendanceHistory(historyRes);
        setMyLeaves(leavesRes);
        setNotifications(notifRes.filter(n => !n.is_read).slice(0, 5));
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Calculate attendance stats
  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;
  let totalDays = 0;

  attendanceHistory.forEach(record => {
    record.entries.forEach(entry => {
      totalDays++;
      if (entry.status === 'present') presentCount++;
      else if (entry.status === 'absent') absentCount++;
      else if (entry.status === 'late') lateCount++;
    });
  });

  const attendancePercentage = totalDays > 0
    ? Math.round(((presentCount + lateCount) / totalDays) * 100)
    : 100;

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
      <PageHeader title={`Welcome, ${user?.name || 'Student'}`} />

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Attendance Rate</span>
            <div className={`stat-card-icon ${attendancePercentage >= 75 ? 'success' : 'danger'}`}>
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{attendancePercentage}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Days Present</span>
            <div className="stat-card-icon success">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{presentCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Days Absent</span>
            <div className="stat-card-icon danger">
              <XCircle size={20} />
            </div>
          </div>
          <div className="stat-card-value">{absentCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-card-label">Late Arrivals</span>
            <div className="stat-card-icon warning">
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card-value">{lateCount}</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <Card>
          <CardHeader title="Quick Actions" />
          <div className="quick-actions">
            <Link to="/attendance/history" className="quick-action">
              <div className="quick-action-icon">
                <FileText size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">View Attendance</div>
                <div className="quick-action-desc">Check your records</div>
              </div>
            </Link>
            <Link to="/leaves/apply" className="quick-action">
              <div className="quick-action-icon">
                <Calendar size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">Apply for Leave</div>
                <div className="quick-action-desc">Submit leave request</div>
              </div>
            </Link>
            <Link to="/timetable" className="quick-action">
              <div className="quick-action-icon">
                <Clock size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">My Timetable</div>
                <div className="quick-action-desc">View class schedule</div>
              </div>
            </Link>
            <Link to="/leaves" className="quick-action">
              <div className="quick-action-icon">
                <FileText size={20} />
              </div>
              <div className="quick-action-text">
                <div className="quick-action-title">My Leaves</div>
                <div className="quick-action-desc">View leave status</div>
              </div>
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Notifications"
            actions={
              <Link to="/notifications" className="btn btn-secondary btn-sm">
                View All
              </Link>
            }
          />
          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
              No new notifications
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  style={{
                    display: 'flex',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3)',
                    background: 'var(--color-gray-50)',
                    borderRadius: 'var(--radius-lg)',
                  }}
                >
                  <Bell size={16} style={{ color: 'var(--color-primary-500)', flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                      {notif.title}
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                      {notif.message}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div style={{ marginTop: 'var(--space-6)' }}>
        <Card>
          <CardHeader
            title="My Leave Requests"
            actions={
              <Link to="/leaves/apply" className="btn btn-primary btn-sm">
                Apply for Leave
              </Link>
            }
          />
          {myLeaves.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-secondary)' }}>
              No leave requests yet
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {myLeaves.slice(0, 5).map((leave) => (
                <div
                  key={leave.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 'var(--space-3)',
                    background: 'var(--color-gray-50)',
                    borderRadius: 'var(--radius-lg)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                      {leave.type.charAt(0).toUpperCase() + leave.type.slice(1)} Leave
                    </div>
                    <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                      {leave.start_date} - {leave.end_date}
                    </div>
                  </div>
                  <span className={`badge badge-${
                    leave.status === 'approved' ? 'success' :
                    leave.status === 'rejected' ? 'danger' : 'warning'
                  }`}>
                    {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
