import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_attendance_trends, get_chronic_absenteeism_alerts } from '../api-client';
import type { DashboardStats, AttendanceTrendsResponse, ChronicAbsenteeismAlert, TrendPeriod } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [trends, setTrends] = useState<AttendanceTrendsResponse | null>(null);
  const [alerts, setAlerts] = useState<ChronicAbsenteeismAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<TrendPeriod>('week');
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, trendsData, alertsData] = await Promise.all([
        get_dashboard_stats(),
        get_attendance_trends({ period }),
        get_chronic_absenteeism_alerts({ page_size: 5 })
      ]);
      setStats(statsData);
      setTrends(trendsData);
      setAlerts(alertsData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [period]);

  const handlePeriodChange = async (newPeriod: TrendPeriod) => {
    setPeriod(newPeriod);
    try {
      const trendsData = await get_attendance_trends({ period: newPeriod });
      setTrends(trendsData);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  if (loading) {
    return <div className="loading-spinner" />;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-card-header">
            <div className="stat-icon blue">👨‍🎓</div>
          </div>
          <div className="stat-value">{stats?.total_students || 0}</div>
          <div className="stat-label">Total Students</div>
        </div>

        <div className="stat-card" onClick={() => navigate(`/attendance?date=${today}&status=present`)}>
          <div className="stat-card-header">
            <div className="stat-icon green">✓</div>
          </div>
          <div className="stat-value">{stats?.present_today || 0}</div>
          <div className="stat-label">Present Today</div>
          <div className="stat-change positive">
            {stats?.attendance_rate_today?.toFixed(1)}% attendance rate
          </div>
        </div>

        <div className="stat-card" onClick={() => navigate(`/attendance?date=${today}&status=absent`)}>
          <div className="stat-card-header">
            <div className="stat-icon red">✗</div>
          </div>
          <div className="stat-value">{stats?.absent_today || 0}</div>
          <div className="stat-label">Absent Today</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/students?chronic_absenteeism=true')}>
          <div className="stat-card-header">
            <div className="stat-icon orange">⚠️</div>
          </div>
          <div className="stat-value">{stats?.chronic_absentees_count || 0}</div>
          <div className="stat-label">Chronic Absentees</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon purple">🏫</div>
          </div>
          <div className="stat-value">{stats?.total_classes || 0}</div>
          <div className="stat-label">Total Classes</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-icon blue">🔔</div>
          </div>
          <div className="stat-value">{stats?.pending_notifications || 0}</div>
          <div className="stat-label">Pending Notifications</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginTop: 24 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Trends</h3>
            <div className="period-selector">
              {(['week', 'month', 'quarter', 'year'] as TrendPeriod[]).map(p => (
                <button
                  key={p}
                  className={`period-btn ${period === p ? 'active' : ''}`}
                  onClick={() => handlePeriodChange(p)}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="chart-container">
            {trends?.data_points && trends.data_points.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', gap: 8, padding: '20px 0' }}>
                {trends.data_points.map((point, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 40,
                        height: `${point.attendance_rate * 2}px`,
                        background: `linear-gradient(180deg, var(--color-accent-primary), var(--color-accent-secondary))`,
                        borderRadius: '4px 4px 0 0',
                        minHeight: 4
                      }}
                    />
                    <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 8 }}>
                      {new Date(point.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--color-text-muted)' }}>
                No trend data available
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Chronic Absenteeism Alerts</h3>
          </div>
          {alerts.length > 0 ? (
            <div>
              {alerts.map(alert => (
                <div
                  key={alert.student_id}
                  onClick={() => navigate(`/students/${alert.student_id}`)}
                  style={{
                    padding: '12px 0',
                    borderBottom: '1px solid var(--color-border)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{alert.student_name}</div>
                      <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                        {alert.grade_level} • {alert.class_name}
                      </div>
                    </div>
                    <span className="pill red">{alert.absence_rate.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 20 }}>
              No chronic absenteeism alerts
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Class Attendance Today</h3>
        </div>
        {stats?.classes_attendance && stats.classes_attendance.length > 0 ? (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Rate</th>
                </tr>
              </thead>
              <tbody>
                {stats.classes_attendance.map(cls => (
                  <tr key={cls.class_id} onClick={() => navigate(`/classes/${cls.class_id}`)} style={{ cursor: 'pointer' }}>
                    <td>{cls.class_name}</td>
                    <td><span className="pill green">{cls.present_count}</span></td>
                    <td><span className="pill red">{cls.absent_count}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 6, background: 'var(--color-bg-tertiary)', borderRadius: 3 }}>
                          <div
                            style={{
                              width: `${cls.attendance_rate}%`,
                              height: '100%',
                              background: cls.attendance_rate >= 90 ? 'var(--color-success)' : cls.attendance_rate >= 80 ? 'var(--color-warning)' : 'var(--color-danger)',
                              borderRadius: 3
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 13, minWidth: 45 }}>{cls.attendance_rate.toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 20 }}>
            No class attendance data for today
          </div>
        )}
      </div>

      {toast && (
        <div className="toast error" onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}