import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_pipeline_stats } from '../api-client';
import type { DashboardStatsResponse, PipelineStatsResponse } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatPercent = (n: number) => n.toFixed(1) + '%';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [pipeline, setPipeline] = useState<PipelineStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p] = await Promise.all([get_dashboard_stats(), get_pipeline_stats()]);
      setStats(s);
      setPipeline(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!stats || !pipeline) return null;
  const pipelineStages = [
    { key: 'draft', label: 'Draft', count: pipeline.draft },
    { key: 'submitted', label: 'Submitted', count: pipeline.submitted },
    { key: 'under_review', label: 'Under Review', count: pipeline.under_review },
    { key: 'pending_approval', label: 'Pending Approval', count: pipeline.pending_approval },
    { key: 'approved', label: 'Approved', count: pipeline.approved },
    { key: 'pending_disbursement', label: 'Pending Disbursement', count: pipeline.pending_disbursement },
    { key: 'disbursed', label: 'Disbursed', count: pipeline.disbursed },
    { key: 'rejected', label: 'Rejected', count: pipeline.rejected },
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of loan management metrics</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-blue)' } as React.CSSProperties} onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-yellow)' } as React.CSSProperties} onClick={() => navigate('/approvals?status=pending')}>
          <div className="stat-label">Pending Applications</div>
          <div className="stat-value">{stats.pending_applications.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-green)' } as React.CSSProperties}>
          <div className="stat-label">Approved Applications</div>
          <div className="stat-value">{stats.approved_applications.toLocaleString()}</div>
          <div className="stat-change positive">↑ {formatPercent(stats.approval_rate_percentage)} rate</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-red)' } as React.CSSProperties}>
          <div className="stat-label">Rejected Applications</div>
          <div className="stat-value">{stats.rejected_applications.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-purple)' } as React.CSSProperties}>
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value amount">{formatCurrency(stats.total_disbursed_amount)}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-orange)' } as React.CSSProperties}>
          <div className="stat-label">Outstanding Amount</div>
          <div className="stat-value amount">{formatCurrency(stats.total_outstanding_amount)}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-green)' } as React.CSSProperties}>
          <div className="stat-label">Total Collected</div>
          <div className="stat-value amount">{formatCurrency(stats.total_collected_amount)}</div>
          <div className="stat-change positive">{formatPercent(stats.collection_efficiency_percentage)} efficiency</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-blue)' } as React.CSSProperties}>
          <div className="stat-label">Active Loans</div>
          <div className="stat-value">{stats.active_loans.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-red)' } as React.CSSProperties} onClick={() => navigate('/loans?overdue=true')}>
          <div className="stat-label">Overdue Loans</div>
          <div className="stat-value">{stats.overdue_loans.toLocaleString()}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-red)' } as React.CSSProperties}>
          <div className="stat-label">NPA Amount</div>
          <div className="stat-value amount">{formatCurrency(stats.npa_amount)}</div>
        </div>
        <div className="stat-card" style={{ '--stat-color': 'var(--accent-blue)' } as React.CSSProperties}>
          <div className="stat-label">Avg Processing Time</div>
          <div className="stat-value">{stats.avg_processing_time_hours.toFixed(1)}h</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Application Pipeline</h3>
        </div>
        <div className="pipeline-chart">
          {pipelineStages.map(stage => (
            <div
              key={stage.key}
              className="pipeline-stage"
              onClick={() => navigate(`/applications?status=${stage.key}`)}
            >
              <div className="pipeline-stage-count">{stage.count}</div>
              <div className="pipeline-stage-label">{stage.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}