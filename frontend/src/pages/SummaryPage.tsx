import React, { useState, useEffect } from 'react';
import { get_metrics_summary } from '../api-client';
import { MetricsSummaryResponse, Period, PERIOD_OPTIONS } from '../types';
export default function MetricsSummaryPage() {
  const [summary, setSummary] = useState<MetricsSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('week');
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_metrics_summary(period);
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state text-danger">{error}</div>;
  if (!summary) return <div className="empty-state">No summary data available</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics Summary</h1>
      </div>
      <div style={{ marginBottom: '1.5rem' }}>
        <div className="period-toggle">
          {PERIOD_OPTIONS.map((p) => (
            <button
              key={p}
              className={`period-btn ${period === p ? 'active' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Jobs</div>
          <div className="stat-value">{summary.total_jobs}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Jobs</div>
          <div className="stat-value">{summary.active_jobs}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Executions</div>
          <div className="stat-value">{summary.total_executions}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Successful Executions</div>
          <div className="stat-value success">{summary.successful_executions}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed Executions</div>
          <div className={`stat-value ${summary.failed_executions > 0 ? 'danger' : ''}`}>
            {summary.failed_executions}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Success Rate</div>
          <div className={`stat-value ${summary.success_rate_percent >= 90 ? 'success' : summary.success_rate_percent < 70 ? 'danger' : ''}`}>
            {summary.success_rate_percent.toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Throughput Parity</div>
          <div className="stat-value">{summary.avg_throughput_parity_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Latency Variance</div>
          <div className={`stat-value ${summary.avg_latency_variance_percent > 10 ? 'danger' : ''}`}>
            {summary.avg_latency_variance_percent.toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Memory Overhead</div>
          <div className={`stat-value ${summary.avg_memory_overhead_percent > 20 ? 'danger' : ''}`}>
            {summary.avg_memory_overhead_percent.toFixed(1)}%
          </div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Summary for {period}</h2>
        <p style={{ color: 'var(--gray-600)' }}>
          This dashboard shows aggregated performance metrics for the selected time period.
          The throughput parity, latency variance, and memory overhead metrics compare the Python
          implementation against the C++ baseline to track migration progress.
        </p>
      </div>
    </div>
  );
}