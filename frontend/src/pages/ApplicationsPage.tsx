import { useState, useEffect } from 'react';
import { get_applications, update_application_status, withdraw_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, ApplicationListParams } from '../types';
import { APPLICATION_STATUS_OPTIONS } from '../types';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 25, total_pages: 0 });
  const [editingStatus, setEditingStatus] = useState<ApplicationResponse | null>(null);
  const [statusForm, setStatusForm] = useState({ status: '', notes: '' });

  const loadData = async (params: ApplicationListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_applications(params);
      setApplications(response.applications);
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

  const handleFilterChange = (key: keyof ApplicationListParams, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const handleWithdraw = async (id: string) => {
    if (!window.confirm('Are you sure you want to withdraw this application?')) return;
    try {
      await withdraw_application(id);
      setApplications(prev => prev.filter(app => app.id !== id));
      setToast('Application withdrawn successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStatus) return;
    try {
      const updatedApp = await update_application_status(editingStatus.id, statusForm);
      setApplications(prev => prev.map(app => app.id === editingStatus.id ? updatedApp : app));
      setEditingStatus(null);
      setStatusForm({ status: '', notes: '' });
      setToast('Application status updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openStatusModal = (app: ApplicationResponse) => {
    setEditingStatus(app);
    setStatusForm({ status: app.status, notes: app.notes || '' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'badge-blue';
      case 'reviewed': return 'badge-yellow';
      case 'shortlisted': return 'badge-orange';
      case 'interview': return 'badge-purple';
      case 'accepted': return 'badge-green';
      case 'rejected': return 'badge-red';
      case 'withdrawn': return 'badge-gray';
      default: return 'badge-gray';
    }
  };

  const columns: Column<ApplicationResponse>[] = [
    {
      key: 'student_name',
      header: 'Student Name'
    },
    {
      key: 'job_title',
      header: 'Job Title'
    },
    {
      key: 'company_name',
      header: 'Company'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: ApplicationResponse[keyof ApplicationResponse]) => (
        <span className={`badge ${getStatusColor(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'applied_at',
      header: 'Applied At',
      render: (value: ApplicationResponse[keyof ApplicationResponse]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'updated_at',
      header: 'Updated At',
      render: (value: ApplicationResponse[keyof ApplicationResponse]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value: ApplicationResponse[keyof ApplicationResponse], row: ApplicationResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => openStatusModal(row)}
          >
            Update Status
          </button>
          <button
            className="btn btn-danger"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => handleWithdraw(String(value))}
          >
            Withdraw
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading applications...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <p className="page-subtitle">Manage job applications and track progress</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value as any)}
              >
                <option value="">All Statuses</option>
                {APPLICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Company Name</label>
              <input
                type="text"
                className="input"
                placeholder="Company name..."
                value={filters.company_id || ''}
                onChange={(e) => handleFilterChange('company_id', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Student Name</label>
              <input
                type="text"
                className="input"
                placeholder="Student name..."
                value={filters.student_id || ''}
                onChange={(e) => handleFilterChange('student_id', e.target.value)}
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
            Applications ({pagination.total})
          </h2>
        </div>
        <div className="card-content">
          {applications.length === 0 ? (
            <div className="empty-state">
              <p>No applications found</p>
            </div>
          ) : (
            <DataTable data={applications} columns={columns} />
          )}
        </div>
      </div>

      {editingStatus && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Update Application Status</h2>
            </div>
            <form onSubmit={handleStatusUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={statusForm.status}
                    onChange={(e) => setStatusForm(prev => ({ ...prev, status: e.target.value }))}
                    required
                  >
                    {APPLICATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={statusForm.notes}
                    onChange={(e) => setStatusForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Optional notes about the status change..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingStatus(null);
                    setStatusForm({ status: '', notes: '' });
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}