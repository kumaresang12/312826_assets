import { useState, useEffect } from 'react';
import { get_dashboard_metrics, get_defect_summary } from '../api-client';
import type { DashboardMetrics, DefectSummary, Shift } from '../types';
import { SHIFT_OPTIONS, SEVERITY_OPTIONS } from '../types';
export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [summary, setSummary] = useState<DefectSummary | null>(null);
  const [shift, setShift] = useState<Shift>('current');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, s] = await Promise.all([get_dashboard_metrics(shift), get_defect_summary(shift)]);
      setMetrics(m);
      setSummary(s);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [shift]);
  useEffect(() => { const interval = setInterval(loadData, 300000); return () => clearInterval(interval); }, [shift]);
  const severityPill = (sev: string) => {
    const cls = sev === 'critical' ? 'pill-red' : sev === 'major' ? 'pill-orange' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{sev}</span>;
  };
  if (loading && !metrics) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Quality Dashboard</h1>
          <p className="page-subtitle">Real-time metrics for Final Test & Pack</p>
        </div>
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Shift</label>
            <select value={shift} onChange={(e) => setShift(e.target.value as Shift)}>
              {SHIFT_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button className="refresh-btn" onClick={loadData} title="Refresh">🔄</button>
        </div>
      </div>
      {metrics && (
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-label">Units Tested</div><div className="stat-value">{metrics.units_tested}</div></div>
          <div className="stat-card"><div className="stat-label">Units Passed</div><div className="stat-value success">{metrics.units_passed}</div></div>
          <div className="stat-card"><div className="stat-label">Units Failed</div><div className="stat-value danger">{metrics.units_failed}</div></div>
          <div className="stat-card"><div className="stat-label">First Pass Yield</div><div className="stat-value">{(metrics.first_pass_yield * 100).toFixed(1)}%</div></div>
          <div className="stat-card"><div className="stat-label">Defect Count</div><div className="stat-value warning">{metrics.defect_count}</div></div>
          <div className="stat-card"><div className="stat-label">Units Packed</div><div className="stat-value">{metrics.units_packed}</div></div>
          <div className="stat-card"><div className="stat-label">Units On Hold</div><div className="stat-value danger">{metrics.units_on_hold}</div></div>
        </div>
      )}
      {summary && (
        <div className="detail-grid mt-1">
          <div className="card">
            <div className="card-title">Defects by Severity</div>
            <div className="stats-grid mt-1">
              {SEVERITY_OPTIONS.map((sev) => (
                <div key={sev} className="stat-card">
                  <div className="stat-label">{sev}</div>
                  <div className={`stat-value ${sev === 'critical' ? 'danger' : sev === 'major' ? 'warning' : ''}`}>
                    {summary.defects_by_severity[sev as keyof typeof summary.defects_by_severity]}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Top Defects</div>
            <div className="table-wrapper mt-1">
              <table>
                <thead><tr><th>Code</th><th>Description</th><th>Count</th><th>Severity</th></tr></thead>
                <tbody>
                  {summary.top_defects.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No defects</td></tr>
                  ) : (
                    summary.top_defects.map((d) => (
                      <tr key={d.defect_code}>
                        <td>{d.defect_code}</td><td>{d.description}</td><td>{d.count}</td><td>{severityPill(d.severity)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {metrics && <p className="page-subtitle mt-1">Last updated: {new Date(metrics.last_updated).toLocaleString()}</p>}
    </div>
  );
}