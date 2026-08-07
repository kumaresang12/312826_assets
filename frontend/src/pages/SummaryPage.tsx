import { useState, useEffect } from 'react';
import { get_reports_summary } from '../api-client';
import type { ReportsSummary } from '../types';

export default function SummaryPage() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_reports_summary();
        setSummary(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div>Loading summary...</div>;
  if (!summary) return <div>No data</div>;
  return (
    <div>
      <h1 className="page-title">Reports Summary</h1>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">Total Requests</div><div className="stat-value">{summary.total_requests}</div></div>
        <div className="stat-card"><div className="stat-label">Resolved</div><div className="stat-value">{summary.resolved_requests}</div></div>
        <div className="stat-card"><div className="stat-label">Avg Resolution</div><div className="stat-value">{summary.avg_resolution_time_hours.toFixed(1)}h</div></div>
        <div className="stat-card"><div className="stat-label">SLA Compliance</div><div className="stat-value">{(summary.sla_compliance_rate * 100).toFixed(1)}%</div></div>
      </div>
    </div>
  );
}