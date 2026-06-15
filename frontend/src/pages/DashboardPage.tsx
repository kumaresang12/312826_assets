import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats, get_applications_trend, list_loan_applications } from '../api-client'
import type { DashboardStats, ApplicationsTrendData, LoanApplicationResponse, Period } from '../types'
import { PERIOD_OPTIONS } from '../types'
export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trend, setTrend] = useState<ApplicationsTrendData[]>([])
  const [recentApps, setRecentApps] = useState<LoanApplicationResponse[]>([])
  const [period, setPeriod] = useState<Period>('weekly')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      try {
        const [s, t, apps] = await Promise.all([
          get_dashboard_stats(),
          get_applications_trend(period),
          list_loan_applications({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ])
        setStats(s)
        setTrend(t.data)
        setRecentApps(apps.items)
      } catch (e) {
        setToast((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [period])
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN')
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats?.total_applications ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats?.pending_approvals ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/loans?status=active')}>
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats?.active_loans ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/emi-schedules')}>
          <div className="stat-label">Overdue EMIs</div>
          <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{stats?.overdue_emis ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value currency">{formatCurrency(stats?.total_disbursed_amount ?? 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Outstanding</div>
          <div className="stat-value currency">{formatCurrency(stats?.total_outstanding ?? 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">MTD Collections</div>
          <div className="stat-value currency">{formatCurrency(stats?.total_collections_mtd ?? 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value">{(stats?.approval_rate ?? 0).toFixed(1)}%</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Applications Trend</h3>
            <select className="input" style={{ minWidth: '120px' }} value={period} onChange={e => setPeriod(e.target.value as Period)}>
              {PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="chart-placeholder">
            <div style={{ width: '100%', padding: '1rem' }}>
              {trend.map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                  <span style={{ width: '80px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.period}</span>
                  <div style={{ flex: 1, height: '24px', background: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.min((t.applications / (Math.max(...trend.map(x => x.applications)) || 1)) * 100, 100)}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-blue), var(--accent-purple))' }}></div>
                  </div>
                  <span style={{ width: '40px', fontSize: '0.875rem', textAlign: 'right' }}>{t.applications}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Applications</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/applications')}>View All</button>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>App #</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentApps.map(app => (
                <tr key={app.id} onClick={() => navigate(`/applications/${app.id}`)} style={{ cursor: 'pointer' }}>
                  <td>{app.application_number}</td>
                  <td>{app.customer_name}</td>
                  <td className="currency">{formatCurrency(app.requested_amount)}</td>
                  <td><span className={`pill pill-${app.status === 'approved' ? 'green' : app.status === 'rejected' ? 'red' : app.status === 'draft' ? 'gray' : 'yellow'}`}>{app.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Key Metrics</h3>
          </div>
          <div className="section-body">
            <div className="detail-row"><span className="detail-label">Avg Ticket Size</span><span className="detail-value currency">{formatCurrency(stats?.average_ticket_size ?? 0)}</span></div>
            <div className="detail-row"><span className="detail-label">Avg Processing Time</span><span className="detail-value">{(stats?.average_processing_time_hours ?? 0).toFixed(1)} hrs</span></div>
            <div className="detail-row"><span className="detail-label">Delinquent Loans</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{stats?.delinquent_loans ?? 0}</span></div>
            <div className="detail-row"><span className="detail-label">NPA Amount</span><span className="detail-value currency" style={{ color: 'var(--accent-red)' }}>{formatCurrency(stats?.npa_amount ?? 0)}</span></div>
            <div className="detail-row"><span className="detail-label">Pending Disbursements</span><span className="detail-value">{stats?.pending_disbursements ?? 0}</span></div>
          </div>
        </div>
      </div>
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}