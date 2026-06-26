import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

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
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card no-hover">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value">{summary.migration_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{summary.open_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=critical')}>
          <div className="stat-label">Critical Incidents</div>
          <div className="stat-value">{summary.critical_incidents}</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">Components by Status</div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
              <div className="stat-label">Pending</div>
              <div className="stat-value small">{summary.components_by_status.pending}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
              <div className="stat-label">In Progress</div>
              <div className="stat-value small">{summary.components_by_status.in_progress}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
              <div className="stat-label">Migrated</div>
              <div className="stat-value small">{summary.components_by_status.migrated}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=tested')}>
              <div className="stat-label">Tested</div>
              <div className="stat-value small">{summary.components_by_status.tested}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?status=deployed')}>
              <div className="stat-label">Deployed</div>
              <div className="stat-value small">{summary.components_by_status.deployed}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">Components by Wave</div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/components?wave=1')}>
              <div className="stat-label">Wave 1</div>
              <div className="stat-value small">{summary.components_by_wave.wave_1}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?wave=2')}>
              <div className="stat-label">Wave 2</div>
              <div className="stat-value small">{summary.components_by_wave.wave_2}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?wave=3')}>
              <div className="stat-label">Wave 3</div>
              <div className="stat-value small">{summary.components_by_wave.wave_3}</div>
            </div>
            <div className="stat-card" onClick={() => navigate('/components?wave=4')}>
              <div className="stat-label">Wave 4</div>
              <div className="stat-value small">{summary.components_by_wave.wave_4}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">Test Coverage</div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card no-hover">
              <div className="stat-label">Avg Unit Coverage</div>
              <div className="stat-value small">{summary.avg_unit_coverage.toFixed(1)}%</div>
            </div>
            <div className="stat-card no-hover">
              <div className="stat-label">Avg Integration Coverage</div>
              <div className="stat-value small">{summary.avg_integration_coverage.toFixed(1)}%</div>
            </div>
            <div className="stat-card no-hover">
              <div className="stat-label">Avg E2E Coverage</div>
              <div className="stat-value small">{summary.avg_e2e_coverage.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}