import { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, FileText } from 'lucide-react';
import { StatsCard } from './StatsCard';
import { AttendanceGauge } from './AttendanceGauge';
import { Loading } from '../ui/Spinner';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { dashboardApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { StudentDashboard as StudentDashboardType, ApiError } from '../../types';

export function StudentDashboard() {
  const [data, setData] = useState<StudentDashboardType | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await dashboardApi.getStudent();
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

  const sickBalance = data.leave_balance?.sick || { total: 10, used: 0, remaining: 10 };
  const casualBalance = data.leave_balance?.casual || { total: 10, used: 0, remaining: 10 };

  return (
    <div className="dashboard">
      <div className="flex gap-6 flex-wrap">
        <Card style={{ flex: 1, minWidth: 200 }}>
          <CardBody style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ marginBottom: 'var(--space-4)' }}>Overall Attendance</h3>
            <AttendanceGauge percentage={data.overall_attendance_percentage} />
            {data.is_below_threshold && (
              <div className="alert alert-danger mt-4">
                <AlertTriangle size={16} />
                <span>You need {data.attendance_deficit} more present days to reach 75%</span>
              </div>
            )}
          </CardBody>
        </Card>

        <div className="stats-grid" style={{ flex: 2 }}>
          <StatsCard
            title="Today's Status"
            value={data.today_status || 'Not Marked'}
            icon={<Calendar size={24} />}
            variant={data.today_status === 'present' ? 'success' : data.today_status === 'absent' ? 'danger' : 'primary'}
          />
          <StatsCard
            title="Sick Leave"
            value={`${sickBalance.used}/${sickBalance.total}`}
            icon={<FileText size={24} />}
          />
          <StatsCard
            title="Casual Leave"
            value={`${casualBalance.used}/${casualBalance.total}`}
            icon={<FileText size={24} />}
          />
        </div>
      </div>

      <div className="dashboard-grid mt-6">
        <Card>
          <CardHeader>Subject-wise Attendance</CardHeader>
          <CardBody>
            {data.subject_wise_attendance.length === 0 ? (
              <p className="text-muted">No subject data available</p>
            ) : (
              <div className="subject-bars">
                {data.subject_wise_attendance.map((subject, index) => (
                  <div key={index} className="subject-bar">
                    <div className="subject-info">
                      <span>{subject.subject_name}</span>
                      <span>{subject.attendance_percentage.toFixed(0)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${subject.attendance_percentage}%`,
                          backgroundColor: subject.attendance_percentage >= 75 ? 'var(--color-success-500)' : 'var(--color-danger-500)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Recent Attendance</CardHeader>
          <CardBody>
            {data.recent_attendance.length === 0 ? (
              <p className="text-muted">No recent records</p>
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
          <CardHeader>Upcoming Holidays</CardHeader>
          <CardBody>
            {data.upcoming_holidays.length === 0 ? (
              <p className="text-muted">No upcoming holidays</p>
            ) : (
              <ul className="holiday-list">
                {data.upcoming_holidays.map((holiday, index) => (
                  <li key={index} className="holiday-item">
                    <Calendar size={16} />
                    <div>
                      <span className="holiday-name">{holiday.name}</span>
                      <span className="holiday-date">{holiday.date}</span>
                    </div>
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
