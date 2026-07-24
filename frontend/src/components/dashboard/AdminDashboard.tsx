import { useState, useEffect } from 'react';
import { Users, GraduationCap, UserCheck, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { StatsCard } from './StatsCard';
import { AttendanceHeatmap } from './AttendanceHeatmap';
import { Loading } from '../ui/Spinner';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { dashboardApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { AdminDashboard as AdminDashboardType, ApiError } from '../../types';

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardType | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await dashboardApi.getAdmin();
        setData(response);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load dashboard', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [showError]);

  if (loading) return <Loading />;
  if (!data) return null;

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <StatsCard
          title="Overall Attendance"
          value={`${data.overall_attendance_percentage.toFixed(1)}%`}
          icon={<TrendingUp size={24} />}
        />
        <StatsCard
          title="Total Students"
          value={data.total_students}
          icon={<GraduationCap size={24} />}
        />
        <StatsCard
          title="Total Teachers"
          value={data.total_teachers}
          icon={<UserCheck size={24} />}
        />
        <StatsCard
          title="Total Parents"
          value={data.total_parents}
          icon={<Users size={24} />}
        />
        <StatsCard
          title="Pending Leave Requests"
          value={data.pending_leave_requests}
          icon={<Clock size={24} />}
          variant={data.pending_leave_requests > 0 ? 'warning' : 'primary'}
        />
        <StatsCard
          title="Unsubmitted Attendance"
          value={data.unsubmitted_attendance_count}
          icon={<AlertTriangle size={24} />}
          variant={data.unsubmitted_attendance_count > 0 ? 'danger' : 'primary'}
        />
      </div>

      <div className="dashboard-grid mt-6">
        <Card className="col-span-2">
          <CardHeader>Attendance Heatmap</CardHeader>
          <CardBody>
            <AttendanceHeatmap data={data.attendance_heatmap} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Low Attendance Alerts</CardHeader>
          <CardBody>
            {data.low_attendance_alerts.length === 0 ? (
              <p className="text-muted">No alerts at this time</p>
            ) : (
              <ul className="alert-list">
                {data.low_attendance_alerts.map((alert, index) => (
                  <li key={index} className="alert-item">
                    <AlertTriangle size={16} style={{ color: 'var(--color-warning-600)' }} />
                    <span>{alert.student_name} - {alert.attendance_percentage}%</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Recent Registrations</CardHeader>
          <CardBody>
            {data.recent_registrations.length === 0 ? (
              <p className="text-muted">No recent registrations</p>
            ) : (
              <ul className="registration-list">
                {data.recent_registrations.map((reg, index) => (
                  <li key={index} className="registration-item">
                    <span className="registration-name">{reg.name}</span>
                    <span className="registration-role badge badge-primary">{reg.role}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
