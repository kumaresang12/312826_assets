import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_jobs, create_job, update_job, delete_job, trigger_job } from '../api-client';
import { JobResponse, JobCreate, JobUpdate, JobListParams, JOB_TYPE_OPTIONS, JOB_STATUS_OPTIONS } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}
function getJobTypePill(type: string): string {
  if (type === 'ETL') return 'pill pill-blue';
  if (type === 'AGGREGATION') return 'pill pill-purple';
  return 'pill pill-green';
}
function getStatusPill(status: string): string {
  if (status === 'active') return 'pill pill-green';
  if (status === 'inactive') return 'pill pill-gray';
  return 'pill pill-red';
}
export default function JobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<JobListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobResponse | null>(null);
  const [createForm, setCreateForm] = useState<JobCreate>({
    name: '',
    description: '',
    job_type: 'ETL',
    schedule_cron: '0 0 * * *',
    timeout_minutes: 60,
    max_retries: 3,
    parallelism: 4,
    memory_limit_gb: 16,
    status: 'active',
  });
  const [editForm, setEditForm] = useState<JobUpdate>({});
  const [triggerParams, setTriggerParams] = useState('{}');
  const [submitting, setSubmitting] = useState(false);
  const loadJobs = async (params: JobListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_jobs(params);
      setJobs(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadJobs(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleFilterChange = (key: keyof JobListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (page: number) => {
    setFilters((f) => ({ ...f, page }));
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_job(createForm);
      showToast('Job created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        job_type: 'ETL',
        schedule_cron: '0 0 * * *',
        timeout_minutes: 60,
        max_retries: 3,
        parallelism: 4,
        memory_limit_gb: 16,
        status: 'active',
      });
      loadJobs(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      await update_job(selectedJob.id, editForm);
      showToast('Job updated successfully', 'success');
      setShowEditModal(false);
      setSelectedJob(null);
      loadJobs(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (job: JobResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${job.name}"?`)) return;
    try {
      await delete_job(job.id);
      showToast('Job deleted successfully', 'success');
      loadJobs(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleTrigger = async () => {
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      const params = JSON.parse(triggerParams);
      await trigger_job(selectedJob.id, { parameters: params });
      showToast('Job triggered successfully', 'success');
      setShowTriggerModal(false);
      setSelectedJob(null);
      setTriggerParams('{}');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = (job: JobResponse) => {
    setSelectedJob(job);
    setEditForm({
      name: job.name,
      description: job.description || '',
      schedule_cron: job.schedule_cron,
      timeout_minutes: job.timeout_minutes,
      max_retries: job.max_retries,
      parallelism: job.parallelism,
      memory_limit_gb: job.memory_limit_gb,
      status: job.status,
    });
    setShowEditModal(true);
  };
  const openTriggerModal = (job: JobResponse) => {
    setSelectedJob(job);
    setTriggerParams('{}');
    setShowTriggerModal(true);
  };
  const columns: Column<JobResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'job_type',
      header: 'Type',
      render: (v) => <span className={getJobTypePill(String(v))}>{String(v)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={getStatusPill(String(v))}>{String(v)}</span>,
    },
    { key: 'schedule_cron', header: 'Schedule' },
    { key: 'parallelism', header: 'Parallelism' },
    {
      key: 'last_run_at',
      header: 'Last Run',
      render: (v) => formatDate(v as string | null),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/jobs/${row.id}`)} title="View">👁️</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
          <button className="btn btn-sm btn-primary" onClick={() => openTriggerModal(row)}>Run Now</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Batch Jobs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Job</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <span className="filter-label">Search</span>
            <input
              type="text"
              placeholder="Search jobs..."
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <span className="filter-label">Type</span>
            <select value={filters.job_type || ''} onChange={(e) => handleFilterChange('job_type', e.target.value)}>
              <option value="">All Types</option>
              {JOB_TYPE_OPTIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Status</span>
            <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
              <option value="">All Status</option>
              {JOB_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state text-danger">{error}</div>
        ) : jobs.length === 0 ? (
          <div className="empty-state">No jobs found</div>
        ) : (
          <>
            <DataTable data={jobs} columns={columns} keyField="id" />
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
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Job</h2>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Name</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="required">Job Type</label>
                  <select
                    value={createForm.job_type}
                    onChange={(e) => setCreateForm({ ...createForm, job_type: e.target.value as typeof createForm.job_type })}
                  >
                    {JOB_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as typeof createForm.status })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="required">Schedule (Cron)</label>
                <input
                  type="text"
                  value={createForm.schedule_cron}
                  onChange={(e) => setCreateForm({ ...createForm, schedule_cron: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Timeout (minutes)</label>
                  <input
                    type="number"
                    value={createForm.timeout_minutes}
                    onChange={(e) => setCreateForm({ ...createForm, timeout_minutes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Max Retries</label>
                  <input
                    type="number"
                    value={createForm.max_retries}
                    onChange={(e) => setCreateForm({ ...createForm, max_retries: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Parallelism</label>
                  <input
                    type="number"
                    value={createForm.parallelism}
                    onChange={(e) => setCreateForm({ ...createForm, parallelism: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Memory Limit (GB)</label>
                  <input
                    type="number"
                    value={createForm.memory_limit_gb}
                    onChange={(e) => setCreateForm({ ...createForm, memory_limit_gb: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.schedule_cron}>
                {submitting ? 'Creating...' : 'Create Job'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedJob && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Job</h2>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Job Type</label>
                  <input type="text" value={selectedJob.job_type} disabled />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}
                  >
                    {JOB_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Schedule (Cron)</label>
                <input
                  type="text"
                  value={editForm.schedule_cron || ''}
                  onChange={(e) => setEditForm({ ...editForm, schedule_cron: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Timeout (minutes)</label>
                  <input
                    type="number"
                    value={editForm.timeout_minutes || ''}
                    onChange={(e) => setEditForm({ ...editForm, timeout_minutes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Max Retries</label>
                  <input
                    type="number"
                    value={editForm.max_retries || ''}
                    onChange={(e) => setEditForm({ ...editForm, max_retries: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Parallelism</label>
                  <input
                    type="number"
                    value={editForm.parallelism || ''}
                    onChange={(e) => setEditForm({ ...editForm, parallelism: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label>Memory Limit (GB)</label>
                  <input
                    type="number"
                    value={editForm.memory_limit_gb || ''}
                    onChange={(e) => setEditForm({ ...editForm, memory_limit_gb: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showTriggerModal && selectedJob && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Trigger Job: {selectedJob.name}</h2>
              <button className="icon-btn" onClick={() => setShowTriggerModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Runtime Parameters (JSON)</label>
                <textarea
                  value={triggerParams}
                  onChange={(e) => setTriggerParams(e.target.value)}
                  placeholder="{}"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTriggerModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleTrigger} disabled={submitting}>
                {submitting ? 'Triggering...' : 'Trigger Execution'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}