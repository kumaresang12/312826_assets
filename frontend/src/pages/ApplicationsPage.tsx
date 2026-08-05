import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_applications, create_application, update_application, screen_application, get_job_requisitions } from '../api-client';
import type { ApplicationResponse, ApplicationRequest, ApplicationListParams, JobRequisitionResponse } from '../types';
import { SCREENING_STATUS_OPTIONS } from '../types';

export default function ApplicationsPage() {
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [jobs, setJobs] = useState<JobRequisitionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<ApplicationListParams>({
    screening_status: (searchParams.get('screening_status') as any) || undefined,
    job_requisition_id: searchParams.get('job_requisition_id') || undefined,
    search: searchParams.get('search') || undefined,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScreenModal, setShowScreenModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState<ApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<ApplicationRequest>({
    job_requisition_id: '',
    candidate_name: '',
    candidate_email: '',
  });
  const [editForm, setEditForm] = useState<ApplicationRequest | null>(null);
  const [screenForm, setScreenForm] = useState({
    screening_status: 'APPROVED' as 'APPROVED' | 'REJECTED' | 'PENDING_INFO',
    screening_score: 75,
    screening_comments: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadJobs();
    loadData();
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  }, [filters, setSearchParams]);

  const loadJobs = async () => {
    try {
      const response = await get_job_requisitions({ status: 'PUBLISHED' });
      setJobs(response.items);
    } catch (err) {
      console.error('Failed to load jobs:', err);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_applications(filters);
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
      const newApp = await create_application(createForm);
      setData([...data, newApp]);
      setShowCreateModal(false);
      setCreateForm({
        job_requisition_id: '',
        candidate_name: '',
        candidate_email: '',
      });
      setToast('Application created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !editForm) return;
    try {
      setSubmitting(true);
      const updatedApp = await update_application(selectedApp.id, editForm);
      setData(data.map(app => app.id === selectedApp.id ? updatedApp : app));
      setShowEditModal(false);
      setSelectedApp(null);
      setEditForm(null);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleScreenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      setSubmitting(true);
      const screenedApp = await screen_application(selectedApp.id, screenForm);
      setData(data.map(app => app.id === selectedApp.id ? screenedApp : app));
      setShowScreenModal(false);
      setSelectedApp(null);
      setScreenForm({
        screening_status: 'APPROVED',
        screening_score: 75,
        screening_comments: '',
      });
      setToast('Application screened successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (app: ApplicationResponse) => {
    setSelectedApp(app);
    setEditForm({
      job_requisition_id: app.job_requisition_id,
      candidate_name: app.candidate_name,
      candidate_email: app.candidate_email,
      candidate_phone: app.candidate_phone,
      resume_url: app.resume_url,
      cover_letter: app.cover_letter,
    });
    setShowEditModal(true);
  };

  const openScreenModal = (app: ApplicationResponse) => {
    setSelectedApp(app);
    setShowScreenModal(true);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const getStatusClass = (status: string) => {
    return `status-pill status-${status.toLowerCase().replace('_', '-')}`;
  };

  const getJobTitle = (jobId: string) => {
    const job = jobs.find(j => j.id === jobId);
    return job ? job.title : 'Unknown Job';
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'candidate_name', header: 'Candidate Name' },
    { key: 'candidate_email', header: 'Email' },
    {
      key: 'job_requisition_id',
      header: 'Job Title',
      render: (value) => getJobTitle(String(value))
    },
    {
      key: 'screening_status',
      header: 'Screening Status',
      render: (value) => <span className={getStatusClass(String(value))}>{String(value)}</span>
    },
    {
      key: 'screening_score',
      header: 'Score',
      render: (value) => value ? String(value) : '-'
    },
    {
      key: 'created_at',
      header: 'Applied',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="button button-sm" onClick={() => navigate(`/applications/${row.id}`)}>
            View Details
          </button>
          <button className="icon-button" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          {row.screening_status === 'PENDING' && (
            <button className="button button-sm" onClick={() => openScreenModal(row)}>
              Screen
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
        <h1 className="page-title">Applications</h1>
        <button className="button button-primary" onClick={() => setShowCreateModal(true)}>
          + New Application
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
              <label className="label">Screening Status</label>
              <select 
                className="select" 
                value={filters.screening_status || ''} 
                onChange={(e) => setFilters({...filters, screening_status: e.target.value as any || undefined})}
              >
                <option value="">All Statuses</option>
                {SCREENING_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Job</label>
              <select 
                className="select" 
                value={filters.job_requisition_id || ''} 
                onChange={(e) => setFilters({...filters, job_requisition_id: e.target.value || undefined})}
              >
                <option value="">All Jobs</option>
                {jobs.map(job => (
                  <option key={job.id} value={job.id}>{job.title}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="label">Search</label>
              <input 
                className="input" 
                type="text" 
                value={filters.search || ''} 
                onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
                placeholder="Search candidates..."
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          {loading ? (
            <div>Loading applications...</div>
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
              <h2 className="modal-title">Create Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Job *</label>
                  <select 
                    className="select" 
                    required 
                    value={createForm.job_requisition_id} 
                    onChange={(e) => setCreateForm({...createForm, job_requisition_id: e.target.value})}
                  >
                    <option value="">Select Job</option>
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>{job.title}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Candidate Name *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={createForm.candidate_name} 
                    onChange={(e) => setCreateForm({...createForm, candidate_name: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Email *</label>
                  <input 
                    className="input" 
                    type="email" 
                    required 
                    value={createForm.candidate_email} 
                    onChange={(e) => setCreateForm({...createForm, candidate_email: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Phone</label>
                  <input 
                    className="input" 
                    type="tel" 
                    value={createForm.candidate_phone || ''} 
                    onChange={(e) => setCreateForm({...createForm, candidate_phone: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Resume URL</label>
                  <input 
                    className="input" 
                    type="url" 
                    value={createForm.resume_url || ''} 
                    onChange={(e) => setCreateForm({...createForm, resume_url: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Cover Letter</label>
                  <textarea 
                    className="textarea" 
                    value={createForm.cover_letter || ''} 
                    onChange={(e) => setCreateForm({...createForm, cover_letter: e.target.value})} 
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
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Job *</label>
                  <select 
                    className="select" 
                    required 
                    value={editForm.job_requisition_id} 
                    onChange={(e) => setEditForm({...editForm, job_requisition_id: e.target.value})}
                  >
                    {jobs.map(job => (
                      <option key={job.id} value={job.id}>{job.title}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Candidate Name *</label>
                  <input 
                    className="input" 
                    type="text" 
                    required 
                    value={editForm.candidate_name} 
                    onChange={(e) => setEditForm({...editForm, candidate_name: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Email *</label>
                  <input 
                    className="input" 
                    type="email" 
                    required 
                    value={editForm.candidate_email} 
                    onChange={(e) => setEditForm({...editForm, candidate_email: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Phone</label>
                  <input 
                    className="input" 
                    type="tel" 
                    value={editForm.candidate_phone || ''} 
                    onChange={(e) => setEditForm({...editForm, candidate_phone: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Resume URL</label>
                  <input 
                    className="input" 
                    type="url" 
                    value={editForm.resume_url || ''} 
                    onChange={(e) => setEditForm({...editForm, resume_url: e.target.value})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Cover Letter</label>
                  <textarea 
                    className="textarea" 
                    value={editForm.cover_letter || ''} 
                    onChange={(e) => setEditForm({...editForm, cover_letter: e.target.value})} 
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

      {showScreenModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Screen Application</h2>
              <button className="modal-close" onClick={() => setShowScreenModal(false)}>✕</button>
            </div>
            <form onSubmit={handleScreenSubmit}>
              <div className="modal-content">
                <div className="input-group">
                  <label className="label">Screening Status *</label>
                  <select 
                    className="select" 
                    required 
                    value={screenForm.screening_status} 
                    onChange={(e) => setScreenForm({...screenForm, screening_status: e.target.value as any})}
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="PENDING_INFO">PENDING_INFO</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Score (1-100) *</label>
                  <input 
                    className="input" 
                    type="number" 
                    min="1" 
                    max="100" 
                    required 
                    value={screenForm.screening_score} 
                    onChange={(e) => setScreenForm({...screenForm, screening_score: Number(e.target.value)})} 
                  />
                </div>
                <div className="input-group">
                  <label className="label">Comments *</label>
                  <textarea 
                    className="textarea" 
                    required 
                    value={screenForm.screening_comments} 
                    onChange={(e) => setScreenForm({...screenForm, screening_comments: e.target.value})} 
                    placeholder="Add screening comments..."
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="button" onClick={() => setShowScreenModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Screening...' : 'Submit Screening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}