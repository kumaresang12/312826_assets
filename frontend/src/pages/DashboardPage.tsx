import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_overview, get_real_time_stats, list_dashboard_alerts } from '../api-client'
import type { DashboardOverview, RealTimeStats, Alert } from '../types'
export default function DashboardPage() {
  const navigate = useNavigate()
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [realTime, setRealTime] = useState<RealTimeStats | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const [ov, rt, al] = await Promise.all([
          get_dashboard_overview(),
          get_real_time_stats(),
          list_dashboard_alerts({ page_size: 5 })
        ])
        setOverview(ov)
        setRealTime(rt)
        setAlerts(al.data)
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [])
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>
  if (error) return <div className="card"><p style={{ color: 'var(--accent-danger)' }}>{error}</p></div>
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">👨‍🎓</div>
          <div className="stat-value">{overview?.total_students}</div>
          <div className="stat-label">Total Students</div>
          <div className="stat-change up">+{overview?.active_students} active</div>
        </div>
        <div className="stat-card success">
          <div className="stat-icon success">✅</div>
          <div className="stat-value">{overview?.overall_attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">📅</div>
          <div className="stat-value">{overview?.todays_sessions}</div>
          <div className="stat-label">Today's Sessions</div>
          <div className="stat-change up">{overview?.sessions_in_progress} in progress</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-icon warning">📝</div>
          <div className="stat-value">{overview?.pending_leave_requests}</div>
          <div className="stat-label">Pending Leaves</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary">👨‍🏫</div>
          <div className="stat-value">{overview?.total_instructors}</div>
          <div className="stat-label">Instructors</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">📋</div>
          <div className="stat-value">{overview?.active_batches}</div>
          <div className="stat-label">Active Batches</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Real-time Activity</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
              <span>Active Sessions</span>
              <strong>{realTime?.active_sessions}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
              <span>Checked In Today</span>
              <strong>{realTime?.students_checked_in_today}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
              <span>Current Hour Rate</span>
              <strong>{realTime?.current_hour_attendance_rate.toFixed(1)}%</strong>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Breakdown</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-success)' }} />
              <span style={{ flex: 1 }}>Present</span>
              <strong>{overview?.attendance_by_status.present}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-danger)' }} />
              <span style={{ flex: 1 }}>Absent</span>
              <strong>{overview?.attendance_by_status.absent}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-warning)' }} />
              <span style={{ flex: 1 }}>Late</span>
              <strong>{overview?.attendance_by_status.late}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent-info)' }} />
              <span style={{ flex: 1 }}>Excused</span>
              <strong>{overview?.attendance_by_status.excused}</strong>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Alerts</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard/alerts')}>View All</button>
        </div>
        {alerts.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No recent alerts</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {alerts.map(alert => (
              <div key={alert.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <span className={`badge ${alert.severity === 'critical' ? 'danger' : alert.severity === 'high' ? 'warning' : 'secondary'}`}>
                  {alert.severity}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500 }}>{alert.title}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{alert.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {realTime?.live_sessions && realTime.live_sessions.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h3 className="card-title">Live Sessions</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {realTime.live_sessions.map(session => (
              <div key={session.session_id} style={{ padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--accent-success)' }}>
                <div style={{ fontWeight: 600, marginBottom: '8px' }}>{session.course_name}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '4px' }}>{session.batch_name}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>{session.instructor_name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge success">{session.present_count}/{session.total_students} present</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}