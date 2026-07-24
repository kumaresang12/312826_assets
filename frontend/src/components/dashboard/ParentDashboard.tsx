import { useState, useEffect } from 'react';
import { AlertTriangle, Calendar } from 'lucide-react';
import { StatsCard } from './StatsCard';
import { Loading } from '../ui/Spinner';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { dashboardApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { ParentDashboard as ParentDashboardType, ApiError } from '../../types';

export function ParentDashboard() {
  const [data, setData] = useState<ParentDashboardType | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await dashboardApi.getParent();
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
        {data.children.map(child => (
          <StatsCard
            key={child.student_id}
            title={child.student_name}
            value={`${child.attendance_percentage.toFixed(1)}%`}
            subtitle={`${child.class_name} - ${child.section_name}`}
            variant={child.is_below_threshold ? 'danger' : 'success'}
          />
        ))}
        <StatsCard
          title="Unread Notifications"
          value={data.unread_notifications}
          icon={<Calendar size={24} />}
        />
      </div>

      <div className="dashboard-grid mt-6">
        {data.alerts.length > 0 && (
          <Card>
            <CardHeader>Alerts</CardHeader>
            <CardBody>
              <ul className="alert-list">
                {data.alerts.map((alert, index) => (
                  <li key={index} className="alert-item danger">
                    <AlertTriangle size={16} />
                    <span>{alert.message}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader>Recent Attendance</CardHeader>
          <CardBody>
            {data.recent_attendance.length === 0 ? (
              <p className="text-muted">No recent attendance records</p>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recent_attendance.map((record, index) => (
                      <tr key={index}>
                        <td>{record.date}</td>
                        <td>
                          <span className={`badge badge-${record.status === 'present' ? 'success' : record.status === 'absent' ? 'danger' : 'warning'}`}>
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Monthly Trend</CardHeader>
          <CardBody>
            {data.monthly_trend.length === 0 ? (
              <p className="text-muted">No trend data available</p>
            ) : (
              <div className="trend-chart">
                {data.monthly_trend.map((item, index) => (
                  <div key={index} className="trend-bar">
                    <div
                      className="trend-fill"
                      style={{
                        height: `${item.attendance_percentage}%`,
                        backgroundColor: item.attendance_percentage >= 75 ? 'var(--color-success-500)' : 'var(--color-danger-500)',
                      }}
                    />
                    <span className="trend-label">{item.month}</span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
