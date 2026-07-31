import { useEffect, useState } from 'react';
import { get_component_stats, get_defect_stats } from '../api-client';
import type { ComponentStats, DefectStats } from '../types';

export default function DashboardPage() {
  const [compStats, setCompStats] = useState<ComponentStats | null>(null);
  const [defectStats, setDefectStats] = useState<DefectStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [cs, ds] = await Promise.all([get_component_stats(), get_defect_stats()]);
        setCompStats(cs);
        setDefectStats(ds);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{compStats?.total_components ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{compStats?.avg_test_coverage?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Lighthouse Score</div>
          <div className="stat-value">{compStats?.avg_lighthouse_score?.toFixed(0) ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Defects</div>
          <div className="stat-value">{defectStats?.open_defects ?? 0}</div>
        </div>
      </div>
    </div>
  );
}