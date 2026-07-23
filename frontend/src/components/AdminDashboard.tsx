import { useState, useEffect } from 'react';
import { Users, CheckCircle, XCircle, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import { getAttendanceStatistics, getDailySubmissionStatus } from '../api-client';
import type { AttendanceStatistics, DailySubmissionStatus } from '../types';

export default function AdminDashboard() {
  const [stats, setStats] = useState<AttendanceStatistics | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<DailySubmissionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, submissionData] = await Promise.all([
        getAttendanceStatistics(),
        getDailySubmissionStatus(),
      ]);
      setStats(statsData);
      setSubmissionStatus(submissionData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-content">
        <div className="alert alert-error">
          <AlertTriangle size={20} />
          {error}
        </div>
      </div>
    );
  }

  const attendanceRate = stats ? Math.round(stats.daily_rate * 100) : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">Overview of attendance statistics and submission status</p>
      </div>

      <div className="page-content">
        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon success">
                <TrendingUp size={24} />
              </div>
            </div>
            <div className="stat-value">{attendanceRate}%</div>
            <div className="stat-label">Attendance Rate (30 days)</div>
            <div className="progress-bar" style={{ marginTop: 'var(--spacing-3)' }}>
              <div className="progress-bar-fill" style={{ width: `${attendanceRate}%` }}></div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon primary">
                <Users size={24} />
              </div>
            </div>
            <div className="stat-value">{stats?.total_students || 0}</div>
            <div className="stat-label">Total Students Tracked</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon success">
                <CheckCircle size={24} />
              </div>
            </div>
            <div className="stat-value">{stats?.total_present || 0}</div>
            <div className="stat-label">Total Present</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon danger">
                <XCircle size={24} />
              </div>
            </div>
            <div className="stat-value">{stats?.total_absent || 0}</div>
            <div className="stat-label">Total Absent</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 'var(--spacing-6)' }}>
          {/* Today's Submission Status */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Today's Submissions</h2>
              <span className="badge badge-pending">
                {submissionStatus?.submitted_count || 0} / {submissionStatus?.total_classes || 0} classes
              </span>
            </div>
            <div className="card-body">
              {submissionStatus?.classes.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                  <p className="empty-state-text">No classes found</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                  {submissionStatus?.classes.map((cls) => (
                    <div
                      key={cls.class_info.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--spacing-3)',
                        backgroundColor: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                          {cls.class_info.name}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                          {cls.teacher_name}
                        </div>
                      </div>
                      <span className={`badge ${cls.submitted ? 'badge-submitted' : 'badge-pending'}`}>
                        {cls.submitted ? 'Submitted' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chronic Absences */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Chronic Absences</h2>
              <span className="badge badge-absent">
                {stats?.chronic_absence_list.length || 0} students
              </span>
            </div>
            <div className="card-body">
              {!stats?.chronic_absence_list.length ? (
                <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                  <CheckCircle size={40} style={{ color: 'var(--color-success-500)', marginBottom: 'var(--spacing-2)' }} />
                  <p className="empty-state-title">No Chronic Absences</p>
                  <p className="empty-state-text">
                    All students are below the 10% absence threshold.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                  {stats.chronic_absence_list.map((student) => (
                    <div
                      key={student.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 'var(--spacing-3)',
                        backgroundColor: 'var(--color-danger-50)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--color-danger-200)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 'var(--font-weight-medium)', fontSize: 'var(--font-size-sm)' }}>
                          {student.first_name} {student.last_name}
                        </div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                          {student.student_id} • {student.grade_level}
                        </div>
                      </div>
                      <AlertTriangle size={20} style={{ color: 'var(--color-danger-500)' }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Attendance Breakdown */}
        <div className="card" style={{ marginTop: 'var(--spacing-6)' }}>
          <div className="card-header">
            <h2 className="card-title">Attendance Breakdown (Last 30 Days)</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--spacing-6)' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-success-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto var(--spacing-3)',
                }}>
                  <CheckCircle size={32} style={{ color: 'var(--color-success-600)' }} />
                </div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                  {stats?.total_present || 0}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Present</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-danger-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto var(--spacing-3)',
                }}>
                  <XCircle size={32} style={{ color: 'var(--color-danger-600)' }} />
                </div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                  {stats?.total_absent || 0}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Absent</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-warning-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto var(--spacing-3)',
                }}>
                  <Clock size={32} style={{ color: 'var(--color-warning-600)' }} />
                </div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                  {stats?.total_late || 0}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Late</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ 
                  width: '80px', 
                  height: '80px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--color-primary-100)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto var(--spacing-3)',
                }}>
                  <AlertTriangle size={32} style={{ color: 'var(--color-primary-600)' }} />
                </div>
                <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)' }}>
                  {stats?.total_excused || 0}
                </div>
                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>Excused</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
