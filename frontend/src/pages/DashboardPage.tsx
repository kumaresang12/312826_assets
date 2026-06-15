import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_summary, get_agent_activity, get_system_health, list_events } from '../api-client'
import type { EventResponse, TimeRange } from '../types'
interface DashboardSummary { agents: { total: number; active: number }; pipelines: { total: number; success_rate: number }; analyses: { total: number; completed_today: number }; insights: { total: number; critical: number }; performance: { system_uptime_percent: number; avg_agent_response_ms: number } }
interface AgentActivity { timeline: Array<{ timestamp: string; active_agents: number; tasks_processed: number; avg_latency_ms: number }> }
interface SystemHealth { status: string; metrics: { cpu_usage: number; memory_usage: number; disk_usage: number; active_connections: number }; components: Array<{ name: string; status: string; latency_ms?: number }> }
const TIME_RANGE_OPTIONS: TimeRange[] = ['1h', '24h', '7d', '30d']
export default function DashboardPage() {
  const navigate = useNavigate()
  const [timeRange, setTimeRange] = useState<TimeRange>('24h')
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [activity, setActivity] = useState<AgentActivity | null>(null)
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [events, setEvents] = useState<EventResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const [s, a, h, e] = await Promise.all([
        get_dashboard_summary(timeRange),
        get_agent_activity({ time_range: timeRange }),
        get_system_health(),
        list_events({ page_size: 10 })
      ])
      setSummary(s)
      setActivity(a)
      setHealth(h)
      setEvents(e.items)
    } catch (err) { setError((err as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData() }, [timeRange])
  const getHealthColor = (status: string) => status === 'healthy' ? 'green' : status === 'degraded' ? 'yellow' : 'red'
  if (error) return <div className="page-content"><div className="card"><div className="card-body"><p style={{ color: 'var(--error)' }}>{error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div></div></div>
  return (
    <>
      <header className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Monitor your agent analytics platform</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div className="time-range-selector">
              {TIME_RANGE_OPTIONS.map((t: TimeRange) => (
                <button key={t} className={`time-range-btn ${timeRange === t ? 'active' : ''}`} onClick={() => setTimeRange(t)}>{t}</button>
              ))}
            </div>
            <button className="btn btn-secondary" onClick={loadData} disabled={loading}>🔄 Refresh</button>
          </div>
        </div>
      </header>
      <div className="page-content">
        {loading && !summary ? (
          <div className="stats-grid">{[...Array(5)].map((_, i) => <div key={i} className="loading-skeleton skeleton-card" />)}</div>
        ) : summary && (
          <>
            <div className="stats-grid">
              <div className="stat-card" onClick={() => navigate('/agents')}>
                <div className="stat-icon blue">🤖</div>
                <div className="stat-value">{summary.agents.total}</div>
                <div className="stat-label">Total Agents</div>
                <div className="stat-change positive">✓ {summary.agents.active} active</div>
              </div>
              <div className="stat-card" onClick={() => navigate('/pipelines')}>
                <div className="stat-icon purple">🔄</div>
                <div className="stat-value">{summary.pipelines.total}</div>
                <div className="stat-label">Pipelines</div>
                <div className="stat-change positive">{summary.pipelines.success_rate.toFixed(1)}% success rate</div>
              </div>
              <div className="stat-card" onClick={() => navigate('/analyses')}>
                <div className="stat-icon green">📈</div>
                <div className="stat-value">{summary.analyses.total}</div>
                <div className="stat-label">Analyses</div>
                <div className="stat-change">{summary.analyses.completed_today} completed today</div>
              </div>
              <div className="stat-card" onClick={() => navigate('/insights?severity=critical')}>
                <div className="stat-icon orange">💡</div>
                <div className="stat-value">{summary.insights.total}</div>
                <div className="stat-label">Insights</div>
                <div className="stat-change negative">{summary.insights.critical} critical</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green">⚡</div>
                <div className="stat-value">{summary.performance.system_uptime_percent.toFixed(1)}%</div>
                <div className="stat-label">System Uptime</div>
                <div className="stat-change">{summary.performance.avg_agent_response_ms.toFixed(0)}ms avg response</div>
              </div>
            </div>
            <div className="detail-grid" style={{ marginBottom: '24px' }}>
              <div className="card">
                <div className="card-header">
                  <span className="card-title">Agent Activity</span>
                </div>
                <div className="card-body">
                  {activity && activity.timeline.length > 0 ? (
                    <div className="chart-placeholder">
                      <div style={{ textAlign: 'left', width: '100%', padding: '20px' }}>
                        {activity.timeline.slice(-8).map((t: { timestamp: string; active_agents: number; tasks_processed: number; avg_latency_ms: number }, i: number) => (
                          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
                            <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{new Date(t.timestamp).toLocaleTimeString()}</span>
                            <span><strong>{t.active_agents}</strong> agents • <strong>{t.tasks_processed}</strong> tasks • <strong>{t.avg_latency_ms.toFixed(0)}ms</strong></span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : <div className="chart-placeholder">No activity data</div>}
                </div>
              </div>
              <div className="card">
                <div className="card-header">
                  <span className="card-title">System Health</span>
                  {health && <span className={`pill ${getHealthColor(health.status)}`}>{health.status}</span>}
                </div>
                <div className="card-body">
                  {health && (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '20px' }}>
                        <div><div className="stat-label">CPU Usage</div><div className="progress-bar"><div className="progress-fill" style={{ width: `${health.metrics.cpu_usage}%` }} /></div><div style={{ fontSize: '13px', marginTop: '4px' }}>{health.metrics.cpu_usage.toFixed(1)}%</div></div>
                        <div><div className="stat-label">Memory Usage</div><div className="progress-bar"><div className="progress-fill" style={{ width: `${health.metrics.memory_usage}%` }} /></div><div style={{ fontSize: '13px', marginTop: '4px' }}>{health.metrics.memory_usage.toFixed(1)}%</div></div>
                        <div><div className="stat-label">Disk Usage</div><div className="progress-bar"><div className="progress-fill" style={{ width: `${health.metrics.disk_usage}%` }} /></div><div style={{ fontSize: '13px', marginTop: '4px' }}>{health.metrics.disk_usage.toFixed(1)}%</div></div>
                        <div><div className="stat-label">Active Connections</div><div style={{ fontSize: '20px', fontWeight: '600' }}>{health.metrics.active_connections}</div></div>
                      </div>
                      <div className="stat-label" style={{ marginBottom: '8px' }}>Components</div>
                      {health.components.map((c: { name: string; status: string; latency_ms?: number }) => (
                        <div key={c.name} className="health-component">
                          <span className="health-name">{c.name}</span>
                          <div className="health-status"><div className={`status-dot ${c.status}`} /><span style={{ fontSize: '13px' }}>{c.latency_ms ? `${c.latency_ms}ms` : c.status}</span></div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-header">
                <span className="card-title">Recent Events</span>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/events')}>View All →</button>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {events.map(e => (
                  <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px', borderBottom: '1px solid var(--border-color)' }}>
                    <span className={`pill ${e.severity === 'critical' ? 'red' : e.severity === 'error' ? 'orange' : e.severity === 'warning' ? 'yellow' : 'blue'}`}>{e.severity}</span>
                    <span style={{ flex: 1 }}>{e.message}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{new Date(e.timestamp).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}