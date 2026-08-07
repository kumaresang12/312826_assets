import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_dashboard_summary();
        setData(res);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!data) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">Total Leads</div>
          <div className="stat-value">{data.total_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-label">Leads Today</div>
          <div className="stat-value">{data.leads_today}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/leads?status=new')}>
          <div className="stat-label">Unassigned Leads</div>
          <div className="stat-value">{data.unassigned_leads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=pending')}>
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{data.pending_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?status=overdue')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{data.overdue_tasks}</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-title">Leads by Status</div>
          <div className="breakdown-grid">
            {Object.entries(data.leads_by_status).map(([key, val]) => (
              <div key={key} className="breakdown-item">
                <span className="breakdown-label">{key.replace(/_/g, ' ')}</span>
                <span className="breakdown-value">{val}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Leads by Category</div>
          <div className="breakdown-grid">
            {Object.entries(data.leads_by_product_category).map(([key, val]) => (
              <div key={key} className="breakdown-item">
                <span className="breakdown-label">{key.replace(/_/g, ' ')}</span>
                <span className="breakdown-value">{val}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Top Sales Reps</div>
          <div className="top-reps-list">
            {data.top_reps.map(rep => (
              <div key={rep.id} className="top-rep-item">
                <span className="top-rep-name">{rep.name}</span>
                <span className="top-rep-count">{rep.active_leads} leads</span>
              </div>
            ))}
            {data.top_reps.length === 0 && <div className="empty-state-text">No reps with active leads</div>}
          </div>
        </div>
      </div>
    </div>
  );
}