import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_job_requisitions, create_job_requisition, update_job_requisition, approve_job_requisition } from '../api-client';
import type { JobRequisitionResponse, JobRequisitionRequest, JobRequisitionListParams } from '../types';
import { JOB_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';

export default function JobRequisitionsPage() {
  const [data, setData] = useState<JobRequisitionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<JobRequisitionListParams>({
    status: (searchParams.get('status') as any) || undefined,
    department: searchParams.get('department') || undefined,
    search: searchParams.get('search') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobRequisitionResponse | null>(null);
  const [createForm, setCreateForm] = useState<JobRequisitionRequest>({
    title: '',
    department: '',
    location: '',
    employment_type: 'FULL_TIME',
    salary_min: 0,
    salary_max: 0,
    description: '',
  });
  const [editForm, setEditForm] = useState<JobRequisitionRequest | null>(null);
  const [approveForm, setApproveForm] = useState({ comments: '' });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_job_requisitions(filters);
      setData(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newJob = await create_job_requisition(createForm);
      setData([...data, newJob]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        department: '',
        location: '',
        employment_type: 'FULL_TIME',
        salary_min: 0,
        salary_max: 0,
        description: '',
      });
      setToast('Job requisition created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !editForm) return;
    try {
      setSubmitting(true);
      const updatedJob = await update_job_requisition(selectedJob.id, editForm);
      setData(data.map(job => job.id === selectedJob.id ? updatedJob : job));
      setShowEditModal(false);
      setSelectedJob(null);
      setEditForm(null);
      setToast('Job requisition updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    try {
      setSubmitting(true);
      const approvedJob = await approve_job_requisition(selectedJob.id, approveForm);
      setData(data.map(job => job.id === selectedJob.id ? approvedJob : job));
      setShowApproveModal(false);
      setSelectedJob(null);
      setApproveForm({ comments: '' });
      setToast('Job requisition approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (job: JobRequisitionResponse) => {
    setSelectedJob(job);
    setEditForm({
      title: job.title,
      department: job.department,
      location: job.location,
      employment_type: job.employment_type,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      description: job.description,
      requirements: job.requirements,
      hiring_manager_id: job.hiring_manager_id,
      recruiter_id: job.recruiter_id,
      target_start_date: job.target_start_date,
    });
    setShowEditModal(true);
  };

  const openApproveModal = (job: JobRequisitionResponse) => {
    setSelectedJob(job);
    setShowApproveModal(true);
  };

  const formatSalaryRange = (min: number, max: number) => {
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  const columns: Column<JobRequisitionResponse>[] = [
    { key: 'atn_number', header: 'ATN' },
    { key: 'title', header: 'Title' },
    { key: 'department', header: 'Department' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    { key: 'employment_type', header: 'Type' },
    {
      key: 'salary_min',
      header: 'Salary Range',
      render: (_, row) => formatSalaryRange(row.salary_min, row.salary_max)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="button button-sm" onClick={() => navigate(`/job-requisitions/${row.id}`)}>
            View Details
          </button>
          <button className="icon-button" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          {row.status !== 'PUBLISHED' && row.status !== 'CLOSED' && (
            <button className="button button-sm" onClick={() => openApproveModal(row)}>
              Approve
            </button>
          )}
        </div>
      )
    },
  ];

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Job Requisitions</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>
          + New Job Requisition
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3 className="filters-title">Filters</h3>
          <button className="icon-button" onClick={loadData}>🔄</button>
        </div>
        <div className="filters-content">
          <div className="filters-grid">
            <div className="input-group">
              <label className="label">Status</label>
              <select 
                className="select" 
                value={filters.status || ''} 
                onChange={(e) => setFilters({...filters, status: e.target.value as any || undefined})}
              >
                <option value="">All Statuses</option>
                {JOB_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Department</label>
              <input 
                className="input" 
                type="text" 
                value={filters.department || ''} 
                onChange={(e) => setFilters({...filters, department: e.target.value || undefined})}
                placeholder="Filter by department"
              />
            </div>
            <div className="input-group">
              <label className="label">Search</label>
              <input 
                className="input" 
                type="text" 
                value={filters.search || ''} 
                onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
                placeholder="Search jobs..."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div>Loading job requisitions...</div>
          ) : error ? (
            <div className="toast toast-error">Error: {error}</div>
          ) : (
            <DataTable data={data} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Job Requisition</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Title *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={createForm.title} 
                    onChange={(e) => setCreateForm({...createForm, title: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Department *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={createForm.department} 
                    onChange={(e) => setCreateForm({...createForm, department: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Location *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={createForm.location} 
                    onChange={(e) => setCreateForm({...createForm, location: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Employment Type *</label>
                  <select 
                    className="select" 
                    required 
                    value={createForm.employment_type} 
                    onChange={(e) => setCreateForm({...createForm, employment_type: e.target.value as any})}
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Salary Min *</label>
                  <input 
                    className="input" 
                    type="number" 
                    required 
                    value={createForm.salary_min} 
                    onChange={(e) => setCreateForm({...createForm, salary_min: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Salary Max *</label>
                  <input 
                    className="input" 
                    type="number" 
                    required 
                    value={createForm.salary_max} 
                    onChange={(e) => setCreateForm({...createForm, salary_max: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Description *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={createForm.description} 
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Requirements</label>
                  <textarea 
                    className="textarea" 
                    value={createForm.requirements || ''} 
                    onChange={(e) => setCreateForm({...createForm, requirements: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Target Start Date</label>
                  <input 
                    className="input" 
                    type="date" 
                    value={createForm.target_start_date || ''} 
                    onChange={(e) => setCreateForm({...createForm, target_start_date: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Job Requisition</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Title *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={editForm.title} 
                    onChange={(e) => setEditForm({...editForm, title: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Department *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={editForm.department} 
                    onChange={(e) => setEditForm({...editForm, department: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Location *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={editForm.location} 
                    onChange={(e) => setEditForm({...editForm, location: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Employment Type *</label>
                  <select 
                    className="select" 
                    required 
                    value={editForm.employment_type} 
                    onChange={(e) => setEditForm({...editForm, employment_type: e.target.value as any})}
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Salary Min *</label>
                  <input 
                    className="input" 
                    type="number" 
                    required 
                    value={editForm.salary_min} 
                    onChange={(e) => setEditForm({...editForm, salary_min: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Salary Max *</label>
                  <input 
                    className="input" 
                    type="number" 
                    required 
                    value={editForm.salary_max} 
                    onChange={(e) => setEditForm({...editForm, salary_max: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Description *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={editForm.description} 
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Requirements</label>
                  <textarea 
                    className="textarea" 
                    value={editForm.requirements || ''} 
                    onChange={(e) => setEditForm({...editForm, requirements: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Target Start Date</label>
                  <input 
                    className="input" 
                    type="date" 
                    value={editForm.target_start_date || ''} 
                    onChange={(e) => setEditForm({...editForm, target_start_date: e.target.value})} 
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Job Requisition</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>✕</button>
            </div>
            <form onSubmit={handleApproveSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Comments *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={approveForm.comments} 
                    onChange={(e) => setApproveForm({...approveForm, comments: e.target.value})} 
                    placeholder="Add approval comments..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}