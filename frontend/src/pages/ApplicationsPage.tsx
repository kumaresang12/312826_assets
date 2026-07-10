import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_applications, delete_application } from '../api-client'
import { DataTable, type Column } from '../components/DataTable'
import { APPLICATION_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types'
import type { ApplicationResponse, ApplicationListParams } from '../types'

export function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, [filters]);

  const loadApplications = async () => {
    try {
      const response = await get_applications(filters);
      setApplications(response.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    
    setDeleting(id);
    try {
      await delete_application(id);
      setApplications(prev => prev.filter(app => app.id !== id));
      setToast('Application deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.replace('_', ' ')}
    </span>
  );

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application Number' },
    { key: 'loan_type', header: 'Loan Type' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => navigate(`/applications/${value}`)}
          >
            View
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(String(value))}
            disabled={deleting === String(value)}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <p className="page-subtitle">Manage your loan applications</p>
      </div>

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Loan Type</label>
          <select 
            className="select"
            value={filters.loan_type || ''}
            onChange={(e) => setFilters({ ...filters, loan_type: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search applications..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>

        <div className="form-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>
            New Application
          </button>
        </div>
      </div>

      <DataTable data={applications} columns={columns} />
    </div>
  );
}