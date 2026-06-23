import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_jobs, list_pipelines } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationJobResponse, MigrationJobListParams, PipelineResponse, JobStatus } from '../types';
import { JOB_STATUS_OPTIONS } from '../types';
export default function MigrationJobsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<MigrationJobResponse[]>([]);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationJobListParams>({
    pipeline_id: searchParams.get('pipeline_id') || undefined,
    status: (searchParams.get('status') as JobStatus) || undefined,
  });
  useEffect(() => {
    const loadPipelines = async () => {
      try {
        const res = await list_pipelines({ page_size: 100 });
        setPipelines(res.items);
      } catch (e) {
        console.error('Failed to load pipelines:', e);
      }
    };
    loadPipelines();
  }, []);
  const loadJobs = async (params: MigrationJobListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_migration_jobs(params);
      setJobs(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadJobs(filters);
  }, [filters]);
  const getStatusPillClass = (status: JobStatus): string => {
    const map: Record<JobStatus, string> = {
      queued: 'pill-gray',
      running: 'pill-indigo',
      paused: 'pill-orange',
      completed: 'pill-green',
      failed: 'pill-red',
      rolled_back: 'pill-purple',
    };
    return map[status] || 'pill-gray';
  };
  const columns: Column<MigrationJobResponse>[] = [
    { key: 'job_number', header: 'Job ID' },
    { key: 'pipeline_name', header: 'Pipeline' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill ${getStatusPillClass(value as JobStatus)}`}>{value}</span>,
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-container">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span className="progress-text">{(value as number).toFixed(0)}%</span>
        </div>
      ),
    },
    { key: 'processed_records', header: 'Processed' },
    { key: 'failed_records', header: 'Failed' },
    {
      key: 'started_at',
      header: 'Started',
      render: (value) => (value ? new Date(value as string).toLocaleString() : '-'),
    },
    {
      key: 'completed_at',
      header: 'Completed',
      render: (value) => (value ? new Date(value as string).toLocaleString() : '-'),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Jobs</h1>
      </div>
      <div className="card">
        <div className="filters">
          <select
            className="filter-select"
            value={filters.pipeline_id || ''}
            onChange={(e) => setFilters((f) => ({ ...f, pipeline_id: e.target.value || undefined }))}
          >
            <option value="">All Pipelines</option>
            {pipelines.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as JobStatus) || undefined }))}
          >
            <option value="">All Statuses</option>
            {JOB_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="loading">Loading jobs...</div>
        ) : error ? (
          <div style={{ color: 'var(--color-error)' }}>Error: {error}</div>
        ) : (
          <DataTable<MigrationJobResponse>
            data={jobs}
            columns={columns}
            onRowClick={(row) => navigate(`/jobs/${row.id}`)}
            actions={(row) => (
              <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/jobs/${row.id}`)}>View</button>
            )}
          />
        )}
      </div>
    </div>
  );
}