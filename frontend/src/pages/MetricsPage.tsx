import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_metrics, list_jobs, get_metrics_summary } from '../api-client';
import { MetricResponse, MetricListParams, MetricsSummaryResponse, JobResponse, METRIC_TYPE_OPTIONS, Period, PERIOD_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}
export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [summary, setSummary] = useState<MetricsSummaryResponse | null>(null);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MetricListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [period, setPeriod] = useState<Period>('week');
  const loadData = async (params: MetricListParams, periodParam: Period) => {
    setLoading(true);
    setError(null);
    try {
      const [metricsRes, summaryRes] = await Promise.all([
        list_metrics(params),
        get_metrics_summary(periodParam),
      ]);
      setMetrics(metricsRes.items);
      setTotal(metricsRes.total);
      setTotalPages(metricsRes.total_pages);
      setSummary(summaryRes);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadJobs = async () => {
      try {
        const res = await list_jobs({ page_size: 100 });
        setJobs(res.items);
      } catch (e) {
        console.error('Failed to load jobs:', e);
      }
    };
    loadJobs();
  }, []);
  useEffect(() => {
    loadData(filters, period);
  }, [filters, period]);
  const handleFilterChange = (key: keyof MetricListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (page: number) => {
    setFilters((f) => ({ ...f, page }));
  };
  const handleRefresh = () => {
    loadData(filters, period);
  };
  const columns: Column<MetricResponse>[] = [
    { key: 'job_name', header: 'Job Name' },
    {
      key: 'metric_type',
      header: 'Type',
      render: (v) => <span className="pill pill-blue">{String(v)}</span>,
    },
    {
      key: 'value',
      header: 'Value',
      render: (v, row) => `${Number(v).toFixed(2)} ${row.unit}`,
    },
    { key: 'unit', header: 'Unit' },
    {
      key: 'baseline_value',
      header: 'Baseline',
      render: (v, row) => (v !== null ? `${Number(v).toFixed(2)} ${row.unit}` : '-'),
    },
    {
      key: 'variance_percent',
      header: 'Variance',
      render: (v) => {
        if (v === null) return '-';
        const num = Number(v);
        const className = num > 0 ? 'text-danger' : num < 0 ? 'text-success' : '';
        return <span className={className}>{num > 0 ? '+' : ''}{num.toFixed(2)}%</span>;
      },
    },
    { key: 'recorded_at', header: 'Recorded', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Performance Metrics</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>🔄 Refresh</button>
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
      {summary && (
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
            <div className="stat-label">Success Rate</div>
            <div className={`stat-value ${summary.success_rate_percent >= 90 ? 'success' : summary.success_rate_percent < 70 ? 'danger' : ''}`}>
              {summary.success_rate_percent.toFixed(1)}%
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Throughput Parity</div>
            <div className="stat-value">{summary.avg_throughput_parity_percent.toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Latency Variance</div>
            <div className={`stat-value ${summary.avg_latency_variance_percent > 10 ? 'danger' : ''}`}>
              {summary.avg_latency_variance_percent.toFixed(1)}%
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Memory Overhead</div>
            <div className={`stat-value ${summary.avg_memory_overhead_percent > 20 ? 'danger' : ''}`}>
              {summary.avg_memory_overhead_percent.toFixed(1)}%
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Failed Executions</div>
            <div className={`stat-value ${summary.failed_executions > 0 ? 'danger' : ''}`}>
              {summary.failed_executions}
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <span className="filter-label">Job</span>
            <select value={filters.job_id || ''} onChange={(e) => handleFilterChange('job_id', e.target.value)}>
              <option value="">All Jobs</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Metric Type</span>
            <select value={filters.metric_type || ''} onChange={(e) => handleFilterChange('metric_type', e.target.value)}>
              <option value="">All Types</option>
              {METRIC_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Start Date</span>
            <input
              type="date"
              value={filters.start_date || ''}
              onChange={(e) => handleFilterChange('start_date', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <span className="filter-label">End Date</span>
            <input
              type="date"
              value={filters.end_date || ''}
              onChange={(e) => handleFilterChange('end_date', e.target.value)}
            />
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state text-danger">{error}</div>
        ) : metrics.length === 0 ? (
          <div className="empty-state">No metrics recorded</div>
        ) : (
          <>
            <DataTable data={metrics} columns={columns} keyField="id" />
            <div className="pagination">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => handlePageChange((filters.page || 1) - 1)}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {filters.page} of {totalPages} ({total} total)
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === totalPages}
                onClick={() => handlePageChange((filters.page || 1) + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}