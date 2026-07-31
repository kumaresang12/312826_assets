import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h3>Production Overview</h3>
        <button className="icon-btn" onClick={loadData} title="Refresh">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h5M20 20v-5h-5"/><path d="M20.49 9A9 9 0 005.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 019 20.49"/></svg>
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/work-orders?status=Active')}>
          <div className="stat-value">{summary.active_work_orders}</div>
          <div className="stat-label">Active Work Orders</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/work-orders?status=Queued')}>
          <div className="stat-value">{summary.queued_work_orders}</div>
          <div className="stat-label">Queued Work Orders</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/work-orders?status=On Hold')}>
          <div className="stat-value">{summary.on_hold_work_orders}</div>
          <div className="stat-label">On Hold</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.completed_today}</div>
          <div className="stat-label">Completed Today</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.units_produced_today}</div>
          <div className="stat-label">Units Produced Today</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-value">{summary.units_scrapped_today}</div>
          <div className="stat-label">Units Scrapped Today</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/materials?status=Open')}>
          <div className="stat-value">{summary.open_material_issues}</div>
          <div className="stat-label">Open Material Issues</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-value">{summary.open_quality_holds}</div>
          <div className="stat-label">Open Quality Holds</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.first_pass_yield_percent.toFixed(1)}%</div>
          <div className="stat-label">First Pass Yield</div>
        </div>
      </div>
    </div>
  );
}