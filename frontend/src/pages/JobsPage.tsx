import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_jobs, create_job, update_job, delete_job, get_companies } from '../api-client';
import { JOB_TYPE_OPTIONS, JOB_STATUS_OPTIONS, EXPERIENCE_LEVEL_OPTIONS } from '../types';
import type { JobResponse, JobRequest, JobListParams, JobType, JobStatus, ExperienceLevel, CompanyResponse } from '../types';

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<JobListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingJob, setEditingJob] = useState<JobResponse | null>(null);
  const [formData, setFormData] = useState<JobRequest>({
    company_id: '',
    title: '',
    job_type: 'full_time',
    location: '',
    description: '',
    requirements: null,
    salary_min: null,
    salary_max: null,
    experience_level: null,
    remote_allowed: false,
    application_deadline: null,
    status: 'active',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadJobs = async (params: JobListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_jobs(params);
      setJobs(response.jobs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCompanies = async () => {
    try {
      const response = await get_companies();
      setCompanies(response.companies);
    } catch (err) {
      console.error('Failed to load companies:', err);
    }
  };

  useEffect(() => {
    loadJobs(filters);
  }, [filters]);

  useEffect(() => {
    loadCompanies();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof JobListParams, value: string | JobType | JobStatus) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingJob) {
        const updated = await update_job(editingJob.id, formData);
        setJobs(prev => prev.map(j => j.id === updated.id ? updated : j));
        setToast('Job updated successfully');
        setEditingJob(null);
      } else {
        const created = await create_job(formData);
        setJobs(prev => [...prev, created]);
        setToast('Job created successfully');
        setShowCreateModal(false);
      }
      setFormData({
        company_id: '',
        title: '',
        job_type: 'full_time',
        location: '',
        description: '',
        requirements: null,
        salary_min: null,
        salary_max: null,
        experience_level: null,
        remote_allowed: false,
        application_deadline: null,
        status: 'active',
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (job: JobResponse) => {
    setFormData({
      company_id: job.company_id,
      title: job.title,
      job_type: job.job_type,
      location: job.location,
      description: job.description,
      requirements: job.requirements,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      experience_level: job.experience_level,
      remote_allowed: job.remote_allowed,
      application_deadline: job.application_deadline,
      status: job.status,
    });
    setEditingJob(job);
  };

  const handleDelete = async (job: JobResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${job.title}"?`)) return;
    try {
      await delete_job(job.id);
      setJobs(prev => prev.filter(j => j.id !== job.id));
      setToast('Job deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingJob(null);
    setFormData({
      company_id: '',
      title: '',
      job_type: 'full_time',
      location: '',
      description: '',
      requirements: null,
      salary_min: null,
      salary_max: null,
      experience_level: null,
      remote_allowed: false,
      application_deadline: null,
      status: 'active',
    });
  };

  const columns: Column<JobResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'company_name', header: 'Company' },
    {
      key: 'job_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'location', header: 'Location' },
    {
      key: 'experience_level',
      header: 'Experience',
      render: (value) => value ? String(value).replace('_', ' ') : 'N/A'
    },
    {
      key: 'salary_min',
      header: 'Salary Range',
      render: (_, row) => {
        if (row.salary_min && row.salary_max) {
          return <span className="salary-range">${row.salary_min.toLocaleString()} - ${row.salary_max.toLocaleString()}</span>;
        }
        if (row.salary_min) {
          return <span className="salary-range">${row.salary_min.toLocaleString()}+</span>;
        }
        return 'N/A';
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'applications_count',
      header: 'Applications',
      render: (value) => Number(value)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(row);
            }}
          >
            Delete
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Jobs</h1>
        <p className="page-subtitle">Manage job postings and recruitment opportunities</p>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="card filters-card">
        <div className="filters-header">
          <h3 className="filters-title">Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search jobs..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Company</label>
            <select
              className="form-select"
              value={filters.company_id || ''}
              onChange={(e) => handleFilterChange('company_id', e.target.value)}
            >
              <option value="">All Companies</option>
              {companies.map(company => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Job Type</label>
            <select
              className="form-select"
              value={filters.job_type || ''}
              onChange={(e) => handleFilterChange('job_type', e.target.value as JobType)}
            >
              <option value="">All Types</option>
              {JOB_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <input
              type="text"
              className="form-input"
              placeholder="Filter by location..."
              value={filters.location || ''}
              onChange={(e) => handleFilterChange('location', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value as JobStatus)}
            >
              <option value="">All Statuses</option>
              {JOB_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Post Job
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadJobs(filters)}
            disabled={loading}
          >
            {loading ? <div className="loading-spinner"></div> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={jobs}
          columns={columns}
          loading={loading}
          emptyMessage="No jobs found"
        />
      </div>

      {(showCreateModal || editingJob) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingJob ? 'Edit Job' : 'Post New Job'}
              </h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Company *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.company_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, company_id: e.target.value }))}
                    >
                      <option value="">Select Company</option>
                      {companies.map(company => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Job Type *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.job_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, job_type: e.target.value as JobType }))}
                    >
                      {JOB_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Experience Level</label>
                    <select
                      className="form-select"
                      value={formData.experience_level || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, experience_level: e.target.value as ExperienceLevel || null }))}
                    >
                      <option value="">Not Specified</option>
                      {EXPERIENCE_LEVEL_OPTIONS.map(level => (
                        <option key={level} value={level}>
                          {level.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as JobStatus }))}
                    >
                      {JOB_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>
                          {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Salary</label>
                    <input
                      type="number"
                      min="0"
                      className="form-input"
                      value={formData.salary_min || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, salary_min: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Salary</label>
                    <input
                      type="number"
                      min="0"
                      className="form-input"
                      value={formData.salary_max || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, salary_max: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Application Deadline</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.application_deadline || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, application_deadline: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <div className="checkbox-item">
                      <input
                        type="checkbox"
                        id="remote_allowed"
                        checked={formData.remote_allowed}
                        onChange={(e) => setFormData(prev => ({ ...prev, remote_allowed: e.target.checked }))}
                      />
                      <label htmlFor="remote_allowed">Remote Work Allowed</label>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Requirements</label>
                  <textarea
                    className="form-textarea"
                    value={formData.requirements || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, requirements: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? <div className="loading-spinner"></div> : (editingJob ? 'Update' : 'Post Job')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}