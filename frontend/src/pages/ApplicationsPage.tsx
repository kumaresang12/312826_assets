import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_applications, create_application, update_application, get_students, get_jobs, get_companies } from '../api-client';
import { APPLICATION_STATUS_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationRequest, ApplicationUpdateRequest, ApplicationListParams, ApplicationStatus, StudentResponse, JobResponse, CompanyResponse } from '../types';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingApplication, setEditingApplication] = useState<ApplicationResponse | null>(null);
  const [formData, setFormData] = useState<ApplicationRequest>({
    student_id: '',
    job_id: '',
    cover_letter: null,
    additional_documents: [],
  });
  const [updateData, setUpdateData] = useState<ApplicationUpdateRequest>({
    status: 'pending',
    recruiter_notes: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadApplications = async (params: ApplicationListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_applications(params);
      setApplications(response.applications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const [studentsRes, jobsRes, companiesRes] = await Promise.all([
        get_students(),
        get_jobs(),
        get_companies(),
      ]);
      setStudents(studentsRes.students);
      setJobs(jobsRes.jobs);
      setCompanies(companiesRes.companies);
    } catch (err) {
      console.error('Failed to load data:', err);
    }
  };

  useEffect(() => {
    loadApplications(filters);
  }, [filters]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ApplicationListParams, value: string | string[]) => {
    setFilters(prev => ({
      ...prev,
      [key]: Array.isArray(value) ? (value.length > 0 ? value : undefined) : (value === '' ? undefined : value),
    }));
  };

  const handleStatusFilter = (status: ApplicationStatus) => {
    const currentStatuses = filters.status || [];
    const newStatuses = currentStatuses.includes(status)
      ? currentStatuses.filter(s => s !== status)
      : [...currentStatuses, status];
    handleFilterChange('status', newStatuses);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingApplication) {
        const updated = await update_application(editingApplication.id, updateData);
        setApplications(prev => prev.map(a => a.id === updated.id ? updated : a));
        setToast('Application updated successfully');
        setEditingApplication(null);
      } else {
        const created = await create_application(formData);
        setApplications(prev => [...prev, created]);
        setToast('Application created successfully');
        setShowCreateModal(false);
      }
      setFormData({
        student_id: '',
        job_id: '',
        cover_letter: null,
        additional_documents: [],
      });
      setUpdateData({
        status: 'pending',
        recruiter_notes: null,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (application: ApplicationResponse) => {
    setUpdateData({
      status: application.status,
      recruiter_notes: application.recruiter_notes,
    });
    setEditingApplication(application);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingApplication(null);
    setFormData({
      student_id: '',
      job_id: '',
      cover_letter: null,
      additional_documents: [],
    });
    setUpdateData({
      status: 'pending',
      recruiter_notes: null,
    });
  };

  const columns: Column<ApplicationResponse>[] = [
    {
      key: 'student_name',
      header: 'Student',
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <div className="avatar">
            {row.student_name.charAt(0)}
          </div>
          {row.student_name}
        </div>
      )
    },
    { key: 'job_title', header: 'Job Title' },
    { key: 'company_name', header: 'Company' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${String(value).replace('_', '-')}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'applied_at',
      header: 'Applied',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'updated_at',
      header: 'Updated',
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
            Update Status
          </button>
        </div>
      )
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <p className="page-subtitle">Track and manage job applications through the recruitment pipeline</p>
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
            <label className="form-label">Student</label>
            <select
              className="form-select"
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Job</label>
            <select
              className="form-select"
              value={filters.job_id || ''}
              onChange={(e) => handleFilterChange('job_id', e.target.value)}
            >
              <option value="">All Jobs</option>
              {jobs.map(job => (
                <option key={job.id} value={job.id}>
                  {job.title} - {job.company_name}
                </option>
              ))}
            </select>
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
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={status}
                  checked={(filters.status || []).includes(status)}
                  onChange={() => handleStatusFilter(status)}
                />
                <label htmlFor={status}>
                  {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Application
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => loadApplications(filters)}
            disabled={loading}
          >
            {loading ? <div className="loading-spinner"></div> : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={applications}
          columns={columns}
          loading={loading}
          emptyMessage="No applications found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Application</h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Job *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.job_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, job_id: e.target.value }))}
                  >
                    <option value="">Select Job</option>
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>
                        {job.title} - {job.company_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Cover Letter</label>
                  <textarea
                    className="form-textarea"
                    value={formData.cover_letter || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, cover_letter: e.target.value || null }))}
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
                  {submitting ? <div className="loading-spinner"></div> : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingApplication && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Application Status</h2>
              <button
                className="btn btn-sm btn-secondary"
                onClick={closeModal}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={updateData.status}
                    onChange={(e) => setUpdateData(prev => ({ ...prev, status: e.target.value as ApplicationStatus }))}
                  >
                    {APPLICATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Recruiter Notes</label>
                  <textarea
                    className="form-textarea"
                    value={updateData.recruiter_notes || ''}
                    onChange={(e) => setUpdateData(prev => ({ ...prev, recruiter_notes: e.target.value || null }))}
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
                  {submitting ? <div className="loading-spinner"></div> : 'Update Application'}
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