import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card info" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.applications_this_month}</div>
          <div className="stat-label">Applications This Month</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/review-queue')}>
          <div className="stat-value">{stats.pending_review}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/review-queue')}>
          <div className="stat-value">{stats.overdue_reviews}</div>
          <div className="stat-label">Overdue Reviews</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.approved_this_month}</div>
          <div className="stat-label">Approved This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.rejected_this_month}</div>
          <div className="stat-label">Rejected This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_processing_days?.toFixed(1) ?? '—'}</div>
          <div className="stat-label">Avg Processing Days</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>Status Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-gray">Draft</span>
              <span>{stats.status_breakdown?.draft ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-blue">Submitted</span>
              <span>{stats.status_breakdown?.submitted ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-yellow">Under Review</span>
              <span>{stats.status_breakdown?.under_review ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-green">Approved</span>
              <span>{stats.status_breakdown?.approved ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-red">Rejected</span>
              <span>{stats.status_breakdown?.rejected ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-gray">Withdrawn</span>
              <span>{stats.status_breakdown?.withdrawn ?? 0}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>Intake Channels</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Manual Entry</span>
              <span>{stats.intake_channel_breakdown?.manual_entry ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Self Service</span>
              <span>{stats.intake_channel_breakdown?.self_service ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Document Upload</span>
              <span>{stats.intake_channel_breakdown?.document_upload ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Common App</span>
              <span>{stats.intake_channel_breakdown?.common_app ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>State Clearinghouse</span>
              <span>{stats.intake_channel_breakdown?.state_clearinghouse ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}