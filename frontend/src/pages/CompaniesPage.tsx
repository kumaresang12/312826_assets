import { useState, useEffect } from 'react';
import { get_companies, verify_company } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { CompanyResponse, CompanyListParams } from '../types';
import { VERIFICATION_STATUS_OPTIONS } from '../types';

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<CompanyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CompanyListParams>({});
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 25, total_pages: 0 });
  const [verifying, setVerifying] = useState<CompanyResponse | null>(null);
  const [verifyForm, setVerifyForm] = useState({ verification_status: '', notes: '' });

  const loadData = async (params: CompanyListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_companies(params);
      setCompanies(response.companies);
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

  const handleFilterChange = (key: keyof CompanyListParams, value: string | undefined) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }));
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifying) return;
    try {
      const updatedCompany = await verify_company(verifying.id, verifyForm);
      setCompanies(prev => prev.map(company => 
        company.id === verifying.id ? updatedCompany : company
      ));
      setVerifying(null);
      setVerifyForm({ verification_status: '', notes: '' });
      setToast('Company verification updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openVerifyModal = (company: CompanyResponse) => {
    setVerifying(company);
    setVerifyForm({ 
      verification_status: company.verification_status, 
      notes: '' 
    });
  };

  const getVerificationColor = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-yellow';
      case 'verified': return 'badge-green';
      case 'rejected': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const getSizeColor = (size: string) => {
    switch (size) {
      case 'startup': return 'badge-purple';
      case 'small': return 'badge-blue';
      case 'medium': return 'badge-teal';
      case 'large': return 'badge-orange';
      case 'enterprise': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const columns: Column<CompanyResponse>[] = [
    {
      key: 'company_name',
      header: 'Company Name'
    },
    {
      key: 'industry',
      header: 'Industry'
    },
    {
      key: 'location',
      header: 'Location'
    },
    {
      key: 'size',
      header: 'Size',
      render: (value: CompanyResponse[keyof CompanyResponse]) => value ? (
        <span className={`badge ${getSizeColor(String(value))}`}>
          {String(value)}
        </span>
      ) : null
    },
    {
      key: 'verification_status',
      header: 'Verification Status',
      render: (value: CompanyResponse[keyof CompanyResponse]) => (
        <span className={`badge ${getVerificationColor(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'job_count',
      header: 'Job Count'
    },
    {
      key: 'application_count',
      header: 'Application Count'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value: CompanyResponse[keyof CompanyResponse], row: CompanyResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => openVerifyModal(row)}
          >
            Verify
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading companies...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Companies</h1>
        <p className="page-subtitle">Manage company registrations and verification</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search companies..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Verification Status</label>
              <select
                className="select"
                value={filters.verification_status || ''}
                onChange={(e) => handleFilterChange('verification_status', e.target.value as any)}
              >
                <option value="">All Statuses</option>
                {VERIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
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
            Companies ({pagination.total})
          </h2>
        </div>
        <div className="card-content">
          {companies.length === 0 ? (
            <div className="empty-state">
              <p>No companies found</p>
            </div>
          ) : (
            <DataTable data={companies} columns={columns} />
          )}
        </div>
      </div>

      {verifying && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Verify Company</h2>
            </div>
            <form onSubmit={handleVerify}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Company: {verifying.company_name}</label>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Current status: {verifying.verification_status}
                  </p>
                </div>
                <div className="form-group">
                  <label className="form-label">Verification Status *</label>
                  <select
                    className="form-select"
                    value={verifyForm.verification_status}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, verification_status: e.target.value }))}
                    required
                  >
                    <option value="">Select status</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={verifyForm.notes}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Optional notes about the verification decision..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setVerifying(null);
                    setVerifyForm({ verification_status: '', notes: '' });
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}