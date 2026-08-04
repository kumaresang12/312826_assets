import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_executive_dashboard } from '../api-client';
import type { ExecutiveDashboardResponse } from '../types';

function DashboardPage() {
  const [data, setData] = useState<ExecutiveDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d');
  const navigate = useNavigate();

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const result = await get_executive_dashboard(timeRange);
        setData(result);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [timeRange]);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      const result = await get_executive_dashboard(timeRange);
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="card">Error: {error}</div>;
  }

  if (!data) {
    return <div className="card">No data available</div>;
  }

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Executive Dashboard</h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as '7d' | '30d' | '90d')}
              className="select"
              style={{ width: 'auto' }}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
            <button onClick={handleRefresh} className="button button-secondary">
              Refresh
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/incidents')}>
            <div className="stat-label">Total Incidents</div>
            <div className="stat-value">{data.total_incidents}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">MTTR (Hours)</div>
            <div className="stat-value">{data.mttr_hours.toFixed(1)}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">First Call Resolution</div>
            <div className="stat-value">{data.fcr_percentage.toFixed(1)}%</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">SLA Compliance</div>
            <div className="stat-value">{data.sla_compliance.toFixed(1)}%</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Agent Resolved</div>
            <div className="stat-value">{data.agent_resolved_percentage.toFixed(1)}%</div>
          </div>
        </div>

        {data.incident_trends && data.incident_trends.length > 0 && (
          <div>
            <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>Incident Trends</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
              {data.incident_trends.map((trend, index) => (
                <div key={index} style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--gray-600)' }}>{trend.date}</div>
                  <div style={{ fontSize: '20px', fontWeight: '600', color: 'var(--gray-900)' }}>{trend.count}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DashboardPage;