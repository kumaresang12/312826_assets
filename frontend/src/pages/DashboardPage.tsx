import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_migration_stats, get_parity_summary, get_defect_summary } from '../api-client';
import type { MigrationStats, ParitySummary, DefectSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [migrationStats, setMigrationStats] = useState<MigrationStats | null>(null);
  const [paritySummary, setParitySummary] = useState<ParitySummary | null>(null);
  const [defectSummary, setDefectSummary] = useState<DefectSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ms, ps, ds] = await Promise.all([get_migration_stats(), get_parity_summary(), get_defect_summary()]);
      setMigrationStats(ms);
      setParitySummary(ps);
      setDefectSummary(ds);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--error)' }}>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Dashboard</h1>
          <p className="page-subtitle">Playwright to Selenium migration progress overview</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-icon blue">🧪</div>
          <div className="stat-value">{migrationStats?.total_tests ?? 0}</div>
          <div className="stat-label">Total Test Cases</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?migration_status=migrated')}>
          <div className="stat-icon green">✅</div>
          <div className="stat-value">{migrationStats?.migration_percentage?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Migration Progress</div>
          <div className="stat-change positive">{migrationStats?.migrated_count ?? 0} migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?migration_status=validated')}>
          <div className="stat-icon purple">🎯</div>
          <div className="stat-value">{migrationStats?.validation_percentage?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Validation Progress</div>
          <div className="stat-change positive">{migrationStats?.validated_count ?? 0} validated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/parity')}>
          <div className="stat-icon yellow">⚖️</div>
          <div className="stat-value">{paritySummary?.parity_rate?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Parity Rate</div>
          <div className="stat-change">{paritySummary?.matched_count ?? 0} matched</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-icon red">🐛</div>
          <div className="stat-value">{defectSummary?.open_count ?? 0}</div>
          <div className="stat-label">Open Defects</div>
          {(defectSummary?.overdue_count ?? 0) > 0 && <div className="stat-change negative">{defectSummary?.overdue_count} overdue</div>}
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases?migration_status=in_progress')}>
          <div className="stat-icon blue">🔄</div>
          <div className="stat-value">{migrationStats?.in_progress_count ?? 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
      </div>
      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-title">Migration by Category</h3>
          <div className="bar-chart">
            {migrationStats?.by_category?.map(cat => (
              <div className="bar-row" key={cat.category}>
                <span className="bar-label">{cat.category.replace(/_/g, ' ')}</span>
                <div className="bar-container">
                  <div className="bar-fill" style={{ width: `${cat.total > 0 ? (cat.migrated / cat.total) * 100 : 0}%`, background: 'var(--accent-gradient)' }} />
                </div>
                <span className="bar-value">{cat.migrated}/{cat.total}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-card">
          <h3 className="chart-title">Defects by Severity</h3>
          <div className="bar-chart">
            {defectSummary?.by_severity?.map(sev => (
              <div className="bar-row" key={sev.severity}>
                <span className="bar-label">{sev.severity.toUpperCase()}</span>
                <div className="bar-container">
                  <div className="bar-fill" style={{ width: `${defectSummary.total_defects > 0 ? (sev.count / defectSummary.total_defects) * 100 : 0}%`, background: sev.severity === 'p0' ? 'var(--error)' : sev.severity === 'p1' ? 'var(--orange)' : sev.severity === 'p2' ? 'var(--warning)' : 'var(--gray)' }} />
                </div>
                <span className="bar-value">{sev.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-card">
          <h3 className="chart-title">Migration Status Distribution</h3>
          <div className="bar-chart">
            <div className="bar-row">
              <span className="bar-label">Pending</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${migrationStats && migrationStats.total_tests > 0 ? (migrationStats.pending_count / migrationStats.total_tests) * 100 : 0}%`, background: 'var(--gray)' }} /></div>
              <span className="bar-value">{migrationStats?.pending_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">In Progress</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${migrationStats && migrationStats.total_tests > 0 ? (migrationStats.in_progress_count / migrationStats.total_tests) * 100 : 0}%`, background: 'var(--info)' }} /></div>
              <span className="bar-value">{migrationStats?.in_progress_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">Migrated</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${migrationStats && migrationStats.total_tests > 0 ? (migrationStats.migrated_count / migrationStats.total_tests) * 100 : 0}%`, background: 'var(--warning)' }} /></div>
              <span className="bar-value">{migrationStats?.migrated_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">Validated</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${migrationStats && migrationStats.total_tests > 0 ? (migrationStats.validated_count / migrationStats.total_tests) * 100 : 0}%`, background: 'var(--success)' }} /></div>
              <span className="bar-value">{migrationStats?.validated_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">Failed</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${migrationStats && migrationStats.total_tests > 0 ? (migrationStats.failed_count / migrationStats.total_tests) * 100 : 0}%`, background: 'var(--error)' }} /></div>
              <span className="bar-value">{migrationStats?.failed_count ?? 0}</span>
            </div>
          </div>
        </div>
        <div className="chart-card">
          <h3 className="chart-title">Parity Validation Summary</h3>
          <div className="bar-chart">
            <div className="bar-row">
              <span className="bar-label">Matched</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${paritySummary && paritySummary.total_validations > 0 ? (paritySummary.matched_count / paritySummary.total_validations) * 100 : 0}%`, background: 'var(--success)' }} /></div>
              <span className="bar-value">{paritySummary?.matched_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">Mismatched</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${paritySummary && paritySummary.total_validations > 0 ? (paritySummary.mismatched_count / paritySummary.total_validations) * 100 : 0}%`, background: 'var(--error)' }} /></div>
              <span className="bar-value">{paritySummary?.mismatched_count ?? 0}</span>
            </div>
            <div className="bar-row">
              <span className="bar-label">Pending</span>
              <div className="bar-container"><div className="bar-fill" style={{ width: `${paritySummary && paritySummary.total_validations > 0 ? (paritySummary.pending_count / paritySummary.total_validations) * 100 : 0}%`, background: 'var(--gray)' }} /></div>
              <span className="bar-value">{paritySummary?.pending_count ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}