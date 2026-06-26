import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function SummaryPage() {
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
  if (loading) return <div className="loading">Loading summary...</div>;
  if (error) return <div className="empty-state"><p className="text-danger">{error}</p></div>;
  if (!summary) return null;
  const completionRate = summary.total_components > 0 ? ((summary.completed_components / summary.total_components) * 100).toFixed(1) : '0';
  const taskCompletionRate = summary.total_tasks > 0 ? ((summary.completed_tasks / summary.total_tasks) * 100).toFixed(1) : '0';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Summary</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{completionRate}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Components Migrated</div>
          <div className="stat-value success">{summary.completed_components} / {summary.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Completed</div>
          <div className="stat-value">{taskCompletionRate}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{summary.avg_test_coverage?.toFixed(1) || 0}%</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Statistics Overview</div>
        <div className="card-body">
          <table>
            <tbody>
              <tr><td>Total Components</td><td>{summary.total_components}</td></tr>
              <tr><td>Completed Components</td><td>{summary.completed_components}</td></tr>
              <tr><td>In Progress Components</td><td>{summary.in_progress_components}</td></tr>
              <tr><td>Total Tasks</td><td>{summary.total_tasks}</td></tr>
              <tr><td>Completed Tasks</td><td>{summary.completed_tasks}</td></tr>
              <tr><td>Overdue Tasks</td><td className="text-danger">{summary.overdue_tasks}</td></tr>
              <tr><td>Total Metrics</td><td>{summary.total_metrics}</td></tr>
              <tr><td>Metrics Meeting Targets</td><td>{summary.metrics_meeting_targets}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}