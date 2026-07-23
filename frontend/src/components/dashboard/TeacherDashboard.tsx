import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, Clock, BookOpen } from 'lucide-react';
import { api } from '../../api-client';
import type { TeacherDashboard as TeacherDashboardData } from '../../types';
import StatCard from '../common/StatCard';
import LoadingSpinner from '../common/LoadingSpinner';
import Badge from '../common/Badge';

export default function TeacherDashboard() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await api.getTeacherDashboard();
      setData(response);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="empty-state">
        <p>Failed to load dashboard data</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teacher Dashboard</h1>
          <p className="page-subtitle">Manage your classes and attendance</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Assigned Classes"
          value={data.assigned_classes_count}
          icon={<BookOpen size={24} />}
          variant="primary"
        />
        <StatCard
          title="Today's Classes"
          value={data.today_classes?.length || 0}
          icon={<Calendar size={24} />}
          variant="info"
        />
        <StatCard
          title="Attendance Pending"
          value={data.attendance_pending}
          icon={<Clock size={24} />}
          variant="warning"
        />
        <StatCard
          title="Attendance Completed"
          value={data.attendance_completed}
          icon={<CheckCircle size={24} />}
          variant="success"
        />
      </div>

      <div className="grid grid-cols-2 gap-6 mt-6">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Calendar size={20} /> Today's Classes
            </h3>
          </div>
          <div className="card-body">
            {data.today_classes && data.today_classes.length > 0 ? (
              <div className="class-list">
                {data.today_classes.map((cls, index) => (
                  <div key={index} className="class-item">
                    <div className="class-info">
                      <h4>{cls.class_name} - {cls.section_name}</h4>
                      <p className="text-sm text-muted">
                        {cls.subject_name} | Period {cls.period_number}
                      </p>
                      <p className="text-xs text-muted">
                        {cls.start_time} - {cls.end_time}
                      </p>
                    </div>
                    <Badge variant={cls.attendance_submitted ? 'success' : 'warning'}>
                      {cls.attendance_submitted ? 'Done' : 'Pending'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No classes scheduled for today</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Clock size={20} /> Today's Timetable
            </h3>
          </div>
          <div className="card-body">
            {data.today_timetable && data.today_timetable.length > 0 ? (
              <div className="timetable-list">
                {data.today_timetable.map((entry, index) => (
                  <div key={index} className="timetable-item">
                    <div className="period-number">P{entry.period_number}</div>
                    <div className="period-details">
                      <div className="font-medium">{entry.subject_name}</div>
                      <div className="text-sm text-muted">
                        {entry.class_name} - {entry.section_name}
                      </div>
                    </div>
                    <div className="period-time text-sm text-muted">
                      {entry.start_time} - {entry.end_time}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>No scheduled periods for today</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
