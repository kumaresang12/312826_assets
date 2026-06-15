import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics, get_sla_status } from '../api-client';
import type { DashboardMetrics, SLAStatusResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [sla, setSla] = useState<SLAStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [m, s] = await Promise.all([get_dashboard_metrics({ period: 'today' }), get_sla_status({})]);
      setMetrics(m);
      setSla(s);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><div className="empty-state-text">{error}</div></div>;
  const inv = metrics?.invoice_metrics;
  const comp = metrics?.complaint_metrics;
  const sc = metrics?.supply_chain_metrics;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card" onClick={() => navigate('/invoices')}>
          <div className="kpi-icon kpi-icon-blue">📄</div>
          <div className="kpi-value">{inv?.total_processed ?? 0}</div>
          <div className="kpi-label">Invoices Processed</div>
          <div className="kpi-trend kpi-trend-up">↑ {((inv?.autonomous_rate ?? 0) * 100).toFixed(1)}% autonomous</div>
        </div>
        <div className="kpi-card" onClick={() => navigate('/invoices')}>
          <div className="kpi-icon kpi-icon-orange">⏳</div>
          <div className="kpi-value">{inv?.pending_approval ?? 0}</div>
          <div className="kpi-label">Pending Approval</div>
          <div className="kpi-trend">Avg {inv?.avg_processing_time_minutes?.toFixed(0) ?? 0} min</div>
        </div>
        <div className="kpi-card" onClick={() => navigate('/complaints')}>
          <div className="kpi-icon kpi-icon-green">📝</div>
          <div className="kpi-value">{comp?.total_received ?? 0}</div>
          <div className="kpi-label">Complaints Received</div>
          <div className="kpi-trend kpi-trend-up">↑ {((comp?.tier1_resolution_rate ?? 0) * 100).toFixed(1)}% Tier 1</div>
        </div>
        <div className="kpi-card" onClick={() => navigate('/complaints')}>
          <div className="kpi-icon kpi-icon-blue">⭐</div>
          <div className="kpi-value">{comp?.avg_csat?.toFixed(1) ?? 'N/A'}</div>
          <div className="kpi-label">Avg CSAT Score</div>
          <div className="kpi-trend">{comp?.open_complaints ?? 0} open</div>
        </div>
        <div className="kpi-card" onClick={() => navigate('/supply-chain')}>
          <div className="kpi-icon kpi-icon-green">⚡</div>
          <div className="kpi-value">{sc?.events_processed ?? 0}</div>
          <div className="kpi-label">SC Events Processed</div>
          <div className="kpi-trend">{sc?.anomalies_detected ?? 0} anomalies</div>
        </div>
        <div className="kpi-card" onClick={() => navigate('/inventory')}>
          <div className="kpi-icon kpi-icon-red">📦</div>
          <div className="kpi-value">{sc?.items_below_reorder ?? 0}</div>
          <div className="kpi-label">Items Below Reorder</div>
          <div className="kpi-trend kpi-trend-up">{((sc?.autonomous_reorder_rate ?? 0) * 100).toFixed(0)}% auto</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="card-title">SLA Status Overview</div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span className="pill pill-success">{sla?.on_track ?? 0} On Track</span>
            <span className="pill pill-warning">{sla?.at_risk ?? 0} At Risk</span>
            <span className="pill pill-danger">{sla?.breached ?? 0} Breached</span>
          </div>
        </div>
        <div className="card-body">
          {sla?.items && sla.items.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr><th>Reference</th><th>Type</th><th>Tier</th><th>Deadline</th><th>Remaining</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {sla.items.slice(0, 10).map(item => (
                    <tr key={item.id} className="table-row-clickable" onClick={() => navigate(`/approvals/${item.id}`)}>
                      <td>{item.reference}</td>
                      <td>{item.entity_type}</td>
                      <td><span className="pill pill-primary">{item.tier}</span></td>
                      <td>{new Date(item.sla_deadline).toLocaleString()}</td>
                      <td>{item.time_remaining_minutes > 0 ? `${item.time_remaining_minutes} min` : 'Overdue'}</td>
                      <td>
                        <span className={`pill ${item.status === 'on_track' ? 'pill-success' : item.status === 'at_risk' ? 'pill-warning' : 'pill-danger'}`}>
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><div className="empty-state-text">No SLA items</div></div>}
        </div>
      </div>
    </div>
  );
}