import { useState, useEffect } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, DashboardStatsParams } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardStatsParams>({});
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_dashboard_stats(filters);
        setStats(data);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleDateChange = (field: 'date_from' | 'date_to', value: string) => {
    setFilters(prev => ({ ...prev, [field]: value || undefined }));
  };
  if (loading) {
    return <div className="loading"><div className="spinner" />Loading...</div>;
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={filters.date_from || ''} onChange={e => handleDateChange('date_from', e.target.value)} />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={filters.date_to || ''} onChange={e => handleDateChange('date_to', e.target.value)} />
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_registrations}</div>
          <div className="stat-label">Total Registrations</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.registrations_today}</div>
          <div className="stat-label">Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.registrations_this_week}</div>
          <div className="stat-label">This Week</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.registrations_this_month}</div>
          <div className="stat-label">This Month</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pending_verification_count}</div>
          <div className="stat-label">Pending Verification</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.email_verification_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Email Verification Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.submission_success_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Submission Success Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.admissions_push_success_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Admissions Push Success</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: stats.failed_submissions_count > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {stats.failed_submissions_count}
          </div>
          <div className="stat-label">Failed Submissions</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Registrations by Program</h3>
          {stats.registrations_by_program.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No data</p>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {stats.registrations_by_program.map(p => (
                <li key={p.program_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span>{p.program_name}</span>
                  <strong>{p.count}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Registrations by Country</h3>
          {stats.registrations_by_country.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No data</p>
          ) : (
            <ul style={{ listStyle: 'none' }}>
              {stats.registrations_by_country.map(c => (
                <li key={c.country} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                  <span>{c.country}</span>
                  <strong>{c.count}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}