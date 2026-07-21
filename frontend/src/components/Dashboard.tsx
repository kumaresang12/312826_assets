import { useState, useEffect } from 'react';
import { getDashboard, getClasses, getAttendanceRecords } from '../api-client';
import type { DashboardMetrics, ClassInfo, AttendanceRecord } from '../types';

function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [recentClasses, setRecentClasses] = useState<ClassInfo[]>([]);
  const [recentAbsences, setRecentAbsences] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [metricsData, classesData, absencesData] = await Promise.all([
          getDashboard(),
          getClasses({ page_size: 5 }),
          getAttendanceRecords({ status: 'ABSENT', page_size: 10 }),
        ]);
        setMetrics(metricsData);
        setRecentClasses(classesData.items);
        setRecentAbsences(absencesData.items);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of attendance tracking system</p>
      </div>

      {metrics && (
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-label">Total Students</div>
            <div className="metric-value">{metrics.total_students}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Total Classes</div>
            <div className="metric-value">{metrics.total_classes}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Today's Attendance Rate</div>
            <div className={`metric-value ${metrics.todays_attendance_rate >= 80 ? 'success' : metrics.todays_attendance_rate >= 60 ? 'warning' : 'danger'}`}>
              {metrics.todays_attendance_rate.toFixed(1)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Students Below Threshold</div>
            <div className={`metric-value ${metrics.students_below_threshold > 0 ? 'warning' : 'success'}`}>
              {metrics.students_below_threshold}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Recent Absences (7 days)</div>
            <div className={`metric-value ${metrics.recent_absences > 5 ? 'warning' : ''}`}>
              {metrics.recent_absences}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Pending Classes Today</div>
            <div className={`metric-value ${metrics.pending_classes_today > 0 ? 'warning' : 'success'}`}>
              {metrics.pending_classes_today}
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-lg)' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Classes</h3>
          </div>
          <div className="card-body">
            {recentClasses.length === 0 ? (
              <div className="empty-state">
                <p>No classes found</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Enrolled</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentClasses.map((cls) => (
                      <tr key={cls.id}>
                        <td>
                          <strong>{cls.name}</strong>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-light)' }}>
                            {cls.class_code}
                          </div>
                        </td>
                        <td>{cls.subject || '-'}</td>
                        <td>{cls.enrolled_count} / {cls.max_students}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Absences</h3>
          </div>
          <div className="card-body">
            {recentAbsences.length === 0 ? (
              <div className="empty-state">
                <p>No recent absences</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAbsences.map((record) => (
                      <tr key={record.id}>
                        <td>{record.student_name}</td>
                        <td>{record.class_name}</td>
                        <td>{new Date(record.date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
