import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_segment_distribution, get_recent_leads } from '../api-client';
import type { DashboardStats, SegmentDistribution, LeadResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [segments, setSegments] = useState<SegmentDistribution[]>([]);
  const [recentLeads, setRecentLeads] = useState<LeadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, seg, leads] = await Promise.all([
        get_dashboard_stats(),
        get_segment_distribution(),
        get_recent_leads(5)
      ]);
      setStats(s);
      setSegments(seg);
      setRecentLeads(leads);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/leads')}>
          <div className="stat-value">{stats.total_leads}</div>
          <div className="stat-label">Total Leads</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/leads?min_score=80')}>
          <div className="stat-value">{stats.hot_leads}</div>
          <div className="stat-label">Hot Leads (80+)</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/campaigns?status=active')}>
          <div className="stat-value">{stats.active_campaigns}</div>
          <div className="stat-label">Active Campaigns</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/templates')}>
          <div className="stat-value">{stats.email_templates}</div>
          <div className="stat-label">Email Templates</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_score.toFixed(1)}</div>
          <div className="stat-label">Average Score</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.leads_today}</div>
          <div className="stat-label">Leads Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.conversion_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Conversion Rate</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">Segment Distribution</div>
          <div className="card-body">
            {segments.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No segment data</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {segments.map(s => (
                  <div key={s.segment} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`pill segment-${s.segment}`}>{s.segment}</span>
                    <div style={{ flex: 1, background: 'var(--bg-tertiary)', borderRadius: '4px', height: '8px' }}>
                      <div style={{ width: `${s.percentage}%`, height: '100%', background: 'var(--accent)', borderRadius: '4px' }}></div>
                    </div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', minWidth: '60px' }}>{s.count} ({s.percentage.toFixed(1)}%)</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Recent Leads</div>
          <div className="card-body">
            {recentLeads.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)' }}>No recent leads</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentLeads.map(lead => (
                  <div key={lead.id} onClick={() => navigate(`/leads/${lead.id}`)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', borderRadius: 'var(--radius)', cursor: 'pointer', transition: 'background 0.15s' }} onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-tertiary)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{lead.first_name || ''} {lead.last_name || ''}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{lead.email}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className={`pill segment-${lead.segment}`}>{lead.segment}</span>
                      <span style={{ fontWeight: 600 }}>{lead.score}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}