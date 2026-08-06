import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationListParams } from '../types';
import { APPLICATION_STATUS_OPTIONS, RISK_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const load = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const data = await list_applications(params);
      setApplications(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300));
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setApplications(apps => apps.filter(a => a.id !== id));
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      pending_approval: 'pill-orange', approved: 'pill-green', rejected: 'pill-red'
    };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const getRiskPill = (tier: string | null) => {
    if (!tier) return <span className="pill pill-gray">N/A</span>;
    const map: Record<string, string> = {
      low: 'pill-green', medium: 'pill-yellow', high: 'pill-orange', very_high: 'pill-red'
    };
    return <span className={`pill ${map[tier] || 'pill-gray'}`}>{tier.replace('_', ' ')}</span>;
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US');

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: v => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'risk_tier', header: 'Risk', render: v => getRiskPill(v as string | null) },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => navigate('/applications/new')}>
          + New Application
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            placeholder="Name, email..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
            style={{ width: 200 }}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationListParams['status'] || undefined }))}
          >
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Risk Tier</label>
          <select
            value={filters.risk_tier || ''}
            onChange={e => setFilters(f => ({ ...f, risk_tier: e.target.value as ApplicationListParams['risk_tier'] || undefined }))}
          >
            <option value="">All</option>
            {RISK_TIER_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : (
          <DataTable
            data={applications}
            columns={columns}
            actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
                {row.status === 'draft' && (
                  <button className="btn btn-sm btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
                )}
              </>
            )}
          />
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}