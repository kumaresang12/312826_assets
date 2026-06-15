import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetricsResponse, Period } from '../types';
import { PERIOD_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('today');
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_dashboard_metrics({ period });
        setMetrics(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--accent-danger)' }}>Error: {error}</div>;
  if (!metrics) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time workflow analytics and KPIs</p>
        </div>
        <select className="filter-select" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
          {PERIOD_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
        </select>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/invoices')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon blue">📄</div>
          <div className="stat-content">
            <div className="stat-value">{metrics.invoice_metrics.total_processed}</div>
            <div className="stat-label">Invoices Processed</div>
            <div className="stat-change positive">↑ {(metrics.invoice_metrics.autonomous_rate * 100).toFixed(1)}% autonomous</div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/complaints')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon purple">💬</div>
          <div className="stat-content">
            <div className="stat-value">{metrics.complaint_metrics.total_received}</div>
            <div className="stat-label">Complaints Received</div>
            <div className="stat-change positive">↑ {(metrics.complaint_metrics.tier1_resolution_rate * 100).toFixed(1)}% tier-1 resolved</div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/supply-chain-events')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon cyan">🔔</div>
          <div className="stat-content">
            <div className="stat-value">{metrics.supply_chain_metrics.events_processed}</div>
            <div className="stat-label">SC Events</div>
            <div className="stat-change negative">{metrics.supply_chain_metrics.anomalies_detected} anomalies</div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/approval-queue')} style={{ cursor: 'pointer' }}>
          <div className="stat-icon yellow">✅</div>
          <div className="stat-content">
            <div className="stat-value">{metrics.approval_queue_summary.total_pending}</div>
            <div className="stat-label">Pending Approvals</div>
            <div className="stat-change negative">{metrics.approval_queue_summary.breached} breached SLA</div>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Invoice Processing</h3></div>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Avg Processing Time</span>
              <span style={{ fontWeight: 600 }}>{metrics.invoice_metrics.avg_processing_time_minutes.toFixed(1)} min</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Accuracy Rate</span>
              <span style={{ fontWeight: 600 }}>{(metrics.invoice_metrics.accuracy_rate * 100).toFixed(1)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>SLA Compliance</span>
              <span style={{ fontWeight: 600 }}>{(metrics.invoice_metrics.sla_compliance_rate * 100).toFixed(1)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Amount</span>
              <span style={{ fontWeight: 600 }}>${metrics.invoice_metrics.total_amount_processed.toLocaleString()}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Complaint Resolution</h3></div>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Avg First Response</span>
              <span style={{ fontWeight: 600 }}>{metrics.complaint_metrics.avg_first_response_minutes.toFixed(1)} min</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>CSAT Score</span>
              <span style={{ fontWeight: 600 }}>{metrics.complaint_metrics.csat_score.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Escalation Rate</span>
              <span style={{ fontWeight: 600 }}>{(metrics.complaint_metrics.escalation_rate * 100).toFixed(1)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Pending Resolution</span>
              <span style={{ fontWeight: 600 }}>{metrics.complaint_metrics.pending_resolution}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Supply Chain Intelligence</h3></div>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Prediction Accuracy</span>
              <span style={{ fontWeight: 600 }}>{(metrics.supply_chain_metrics.prediction_accuracy * 100).toFixed(1)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Autonomous Reorders</span>
              <span style={{ fontWeight: 600 }}>{(metrics.supply_chain_metrics.autonomous_reorder_rate * 100).toFixed(1)}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Low Stock Items</span>
              <span style={{ fontWeight: 600, color: 'var(--accent-warning)' }}>{metrics.supply_chain_metrics.low_stock_items}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Pending Reorders</span>
              <span style={{ fontWeight: 600 }}>{metrics.supply_chain_metrics.pending_reorders}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Token Usage</h3></div>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Total Tokens</span>
              <span style={{ fontWeight: 600 }}>{metrics.token_usage.total_tokens.toLocaleString()}</span>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Budget Remaining</span>
                <span style={{ fontWeight: 600 }}>{metrics.token_usage.budget_remaining_percent.toFixed(1)}%</span>
              </div>
              <div className="metric-bar">
                <div className="metric-bar-fill blue" style={{ width: `${metrics.token_usage.budget_remaining_percent}%` }}></div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Invoice: {metrics.token_usage.invoice_tokens.toLocaleString()}</span>
              <span style={{ color: 'var(--text-muted)' }}>Complaint: {metrics.token_usage.complaint_tokens.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}