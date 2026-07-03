import { useState, useEffect } from 'react';
import { get_jobs, create_job, update_job, delete_job } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { JobResponse, JobListParams, JobRequest } from '../types';
import { JOB_TYPE_OPTIONS, JOB_STATUS_OPTIONS } from '../types';

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<JobListParams>({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 25, total_pages: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState<JobResponse | null>(null);
  const [formData, setFormData] = useState<JobRequest>({
    title: '',
    description: '',
    job_type: 'full_time',
    location: '',
    required_skills: [],
    preferred_skills: [],
    experience_required: 'entry',
    salary_min: undefined,
    salary_max: undefined,
    application_deadline: '',
    status: 'draft'
  });

  const loadData = async (params: JobListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_jobs(params);
      setJobs(response.jobs);
      setPagination({
        total: response.total,
        page: response.page,
        page_size: response.page_size,
        total_pages: response.total_pages
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof JobListParams, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = { 
        ...formData,
        required_skills: formData.required_skills?.length ? formData.required_skills : undefined,
        preferred_skills: formData.preferred_skills?.length ? formData.preferred_skills : undefined
      };
      const newJob = await create_job(data);
      setJobs(prev => [newJob, ...prev]);
      setShowCreateModal(false);
      resetForm();
      setToast('Job created successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;
    try {
      const data = { 
        ...formData,
        required_skills: formData.required_skills?.length ? formData.required_skills : undefined,
        preferred_skills: formData.preferred_skills?.length ? formData.preferred_skills : undefined
      };
      const updatedJob = await update_job(editingJob.id, data);
      setJobs(prev => prev.map(job => job.id === editingJob.id ? updatedJob : job));
      setEditingJob(null);
      resetForm();
      setToast('Job updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this job?')) return;
    try {
      await delete_job(id);
      setJobs(prev => prev.filter(job => job.id !== id));
      setToast('Job deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      job_type: 'full_time',
      location: '',
      required_skills: [],
      preferred_skills: [],
      experience_required: 'entry',
      salary_min: undefined,
      salary_max: undefined,
      application_deadline: '',
      status: 'draft'
    });
  };

  const openEditModal = (job: JobResponse) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      description: job.description,
      job_type: job.job_type,
      location: job.location,
      required_skills: job.required_skills || [],
      preferred_skills: job.preferred_skills || [],
      experience_required: job.experience_required,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      application_deadline: job.application_deadline || '',
      status: job.status || 'draft'
    });
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'full_time': return 'badge-blue';
      case 'part_time': return 'badge-teal';
      case 'internship': return 'badge-purple';
      case 'contract': return 'badge-orange';
      default: return 'badge-gray';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'badge-gray';
      case 'published': return 'badge-green';
      case 'closed': return 'badge-yellow';
      case 'archived': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const columns: Column<JobResponse>[] = [
    {
      key: 'title',
      header: 'Title'
    },
    {
      key: 'company_name',
      header: 'Company'
    },
    {
      key: 'location',
      header: 'Location'
    },
    {
      key: 'job_type',
      header: 'Type',
      render: (value: JobResponse[keyof JobResponse]) => (
        <span className={`badge ${getBadgeColor(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'salary_min',
      header: 'Salary Range',
      render: (value: JobResponse[keyof JobResponse], row: JobResponse) => {
        if (!value && !row.salary_max) return '-';
        return `$${value || 0} - $${row.salary_max || 0}`;
      }
    },
    {
      key: 'application_deadline',
      header: 'Deadline',
      render: (value: JobResponse[keyof JobResponse]) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: JobResponse[keyof JobResponse]) => (
        <span className={`badge ${getStatusColor(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'application_count',
      header: 'Applications'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value: JobResponse[keyof JobResponse], row: JobResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => handleDelete(String(value))}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading jobs...</div>;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Jobs</h1>
            <p className="page-subtitle">Manage job postings and applications</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Post Job
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search jobs..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Job Type</label>
              <select
                className="select"
                value={filters.job_type || ''}
                onChange={(e) => handleFilterChange('job_type', e.target.value as any)}
              >
                <option value="">All Types</option>
                {JOB_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Location</label>
              <input
                type="text"
                className="input"
                placeholder="City, State..."
                value={filters.location || ''}
                onChange={(e) => handleFilterChange('location', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Skills</label>
              <input
                type="text"
                className="input"
                placeholder="JavaScript, React..."
                value={filters.skills || ''}
                onChange={(e) => handleFilterChange('skills', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            Job Postings ({pagination.total})
          </h2>
        </div>
        <div className="card-content">
          {jobs.length === 0 ? (
            <div className="empty-state">
              <p>No jobs found</p>
            </div>
          ) : (
            <DataTable data={jobs} columns={columns} />
          )}
        </div>
      </div>

      {(showCreateModal || editingJob) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingJob ? 'Edit Job' : 'Create Job'}
              </h2>
            </div>
            <form onSubmit={editingJob ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Type *</label>
                  <select
                    className="form-select"
                    value={formData.job_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, job_type: e.target.value as any }))}
                    required
                  >
                    {JOB_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Required Skills</label>
                  <textarea
                    className="form-textarea"
                    placeholder="One skill per line"
                    value={formData.required_skills?.join('\n') || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      required_skills: e.target.value.split('\n').filter(s => s.trim()) 
                    }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Skills</label>
                  <textarea
                    className="form-textarea"
                    placeholder="One skill per line"
                    value={formData.preferred_skills?.join('\n') || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      preferred_skills: e.target.value.split('\n').filter(s => s.trim()) 
                    }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary Min</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.salary_min || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      salary_min: e.target.value ? Number(e.target.value) : undefined 
                    }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary Max</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.salary_max || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      salary_max: e.target.value ? Number(e.target.value) : undefined 
                    }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Application Deadline</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.application_deadline || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, application_deadline: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {JOB_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingJob(null);
                    resetForm();
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingJob ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}