import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_executions, list_jobs, cancel_execution } from '../api-client';
import { ExecutionResponse, ExecutionListParams, JobResponse, EXECUTION_STATUS_OPTIONS } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    pending: 'pill pill-yellow',
    running: 'pill pill-blue',
    completed: 'pill pill-green',
    failed: 'pill pill-red',
    cancelled: 'pill pill-gray',
  };
  return map[status] || 'pill pill-gray';
}
export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const loadExecutions = async (params: ExecutionListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_executions(params);
      setExecutions(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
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
    loadExecutions(filters);
  }, [filters]);
  const handleFilterChange = (key: keyof ExecutionListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (page: number) => {
    setFilters((f) => ({ ...f, page }));
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async (execution: ExecutionResponse) => {
    if (!window.confirm(`Are you sure you want to cancel execution ${execution.execution_number}?`)) return;
    setCancelling(execution.id);
    try {
      await cancel_execution(execution.id);
      showToast('Execution cancelled', 'success');
      loadExecutions(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCancelling(null);
    }
  };
  const handleRefresh = () => {
    loadExecutions(filters);
  };
  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'job_name', header: 'Job Name' },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPill(String(v))}>{String(v)}</span>,
    },
    { key: 'trigger_type', header: 'Trigger' },
    { key: 'started_at', header: 'Started', render: (v) => formatDate(v as string | null) },
    { key: 'duration_seconds', header: 'Duration', render: (v) => formatDuration(v as number | null) },
    {
      key: 'records_processed',
      header: 'Records',
      render: (v) => (v !== null ? Number(v).toLocaleString() : '-'),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/executions/${row.id}`)} title="View">👁️</button>
          {(row.status === 'pending' || row.status === 'running') && (
            <button
              className="btn btn-sm btn-danger"
              onClick={() => handleCancel(row)}
              disabled={cancelling === row.id}
            >
              {cancelling === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Job Executions</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>🔄 Refresh</button>
      </div>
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
            <span className="filter-label">Status</span>
            <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
              <option value="">All Status</option>
              {EXECUTION_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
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
        ) : executions.length === 0 ? (
          <div className="empty-state">No executions found</div>
        ) : (
          <>
            <DataTable data={executions} columns={columns} keyField="id" />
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
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}