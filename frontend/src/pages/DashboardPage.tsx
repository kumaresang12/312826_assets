import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, TestResultResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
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
  if (!summary) return null;
  const completionRate = summary.total_components > 0 ? Math.round((summary.components_by_status.completed / summary.total_components) * 100) : 0;
  const renderPriorityStars = (priority: number) => '★'.repeat(6 - priority) + '☆'.repeat(priority - 1);
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
          <div className="stat-subtitle">{completionRate}% completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Coverage</div>
          <div className="stat-value">{summary.average_coverage?.toFixed(1) ?? 0}%</div>
          <div className="progress-bar" style={{ marginTop: 8 }}>
            <div className="progress-fill" style={{ width: `${summary.average_coverage ?? 0}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Defects</div>
          <div className="stat-value" style={{ color: summary.open_defects > 0 ? 'var(--danger)' : 'inherit' }}>{summary.open_defects}</div>
          <div className="stat-subtitle">{summary.critical_defects} critical</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Defects</div>
          <div className="stat-value">{summary.total_defects}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Components by Status</span>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/components')}>View All</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(summary.components_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Components by Wave</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(summary.components_by_wave).map(([wave, count]) => (
              <div key={wave} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge badge-${wave}`}>{wave.toUpperCase()}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <span className="card-title">Recent Test Results</span>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/test-results')}>View All</button>
        </div>
        {summary.recent_test_results.length === 0 ? (
          <div className="empty-state"><p>No test results yet</p></div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {summary.recent_test_results.map((tr: TestResultResponse) => (
              <div key={tr.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--gray-100)', cursor: 'pointer' }} onClick={() => navigate('/test-results')}>
                <div>
                  <span style={{ fontWeight: 500 }}>{tr.component_name}</span>
                  <span style={{ color: 'var(--gray-500)', marginLeft: 8 }}>{tr.test_type}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`pill pill-${tr.result}`}>{tr.result}</span>
                  {tr.coverage !== null && <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{tr.coverage}%</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
        <button className="btn btn-primary" onClick={() => navigate('/components')}>View All Components</button>
        <button className="btn btn-secondary" onClick={() => navigate('/defects')}>View All Defects</button>
      </div>
    </div>
  );
}