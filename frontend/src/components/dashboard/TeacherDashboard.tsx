import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, FileText, CheckCircle } from 'lucide-react';
import { StatsCard } from './StatsCard';
import { TodaySchedule } from './TodaySchedule';
import { Loading } from '../ui/Spinner';
import { Card, CardHeader, CardBody } from '../ui/Card';
import { Button } from '../ui/Button';
import { dashboardApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { TeacherDashboard as TeacherDashboardType, ApiError } from '../../types';

export function TeacherDashboard() {
  const [data, setData] = useState<TeacherDashboardType | null>(null);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await dashboardApi.getTeacher();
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

  // Transform schedule to expected format
  const schedule = data.today_schedule.map(item => ({
    ...item,
    room: item.room === null ? undefined : item.room,
  }));

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <StatsCard
          title="Assigned Classes"
          value={data.assigned_classes_count}
          icon={<FileText size={24} />}
        />
        <StatsCard
          title="Attendance Completion"
          value={`${data.attendance_completion_today.toFixed(0)}%`}
          icon={<CheckCircle size={24} />}
          variant={data.attendance_completion_today === 100 ? 'success' : 'warning'}
        />
        <StatsCard
          title="Pending Leave Requests"
          value={data.pending_leave_requests}
          icon={<Clock size={24} />}
          variant={data.pending_leave_requests > 0 ? 'warning' : 'primary'}
        />
      </div>

      <div className="dashboard-grid mt-6">
        <Card className="col-span-2">
          <CardHeader>Today's Schedule</CardHeader>
          <CardBody>
            <TodaySchedule schedule={schedule} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Pending Attendance</CardHeader>
          <CardBody>
            {data.pending_attendance.length === 0 ? (
              <div className="text-center" style={{ padding: 'var(--space-6)' }}>
                <CheckCircle size={48} style={{ color: 'var(--color-success-500)', marginBottom: 'var(--space-4)' }} />
                <p className="text-muted">All attendance submitted!</p>
              </div>
            ) : (
              <ul className="pending-list">
                {data.pending_attendance.map((item, index) => (
                  <li key={index} className="pending-item">
                    <div className="pending-info">
                      <span className="pending-class">{item.class_name} - {item.section_name}</span>
                      <span className="pending-date">{item.date}</span>
                    </div>
                    <Link to={`/attendance/mark/${item.class_id}/${item.section_id}`}>
                      <Button size="sm">Mark</Button>
                    </Link>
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
