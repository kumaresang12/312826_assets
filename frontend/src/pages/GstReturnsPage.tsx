import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_gst_returns, create_gst_return, file_gst_return } from '../api-client';
import type { 
  GstReturnResponse, 
  GstReturnListParams, 
  GstReturnRequest,
  ReturnType,
  ReturnStatus
} from '../types';
import { RETURN_TYPE_OPTIONS, RETURN_STATUS_OPTIONS } from '../types';

export default function GstReturnsPage() {
  const [searchParams] = useSearchParams();
  const [returns, setReturns] = useState<GstReturnResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState<GstReturnListParams>({
    status: searchParams.get('status') as ReturnStatus || undefined
  });
  const [form, setForm] = useState<GstReturnRequest>({
    return_type: 'GSTR1',
    filing_period: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [filing, setFiling] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadReturns = async (params: GstReturnListParams = {}) => {
    try {
      const response = await get_gst_returns(params);
      setReturns(response.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadReturns(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof GstReturnListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_gst_return(form);
      setToast('GST return created successfully');
      setShowModal(false);
      loadReturns(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleFileReturn = async (id: string) => {
    if (!window.confirm('Are you sure you want to file this return?')) return;
    
    setFiling(id);
    try {
      await file_gst_return(id);
      setToast('Return filed successfully');
      loadReturns(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setFiling(null);
    }
  };

  const handleCreate = () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    setForm({
      return_type: 'GSTR1',
      filing_period: currentMonth
    });
    setShowModal(true);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadReturns(filters);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const columns: Column<GstReturnResponse>[] = [
    { key: 'return_type', header: 'Return Type' },
    { key: 'filing_period', header: 'Filing Period' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${String(value)}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => new Date(String(value)).toLocaleDateString('en-GB')
    },
    { key: 'total_transactions', header: 'Transactions' },
    { 
      key: 'total_tax_amount', 
      header: 'Tax Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    { 
      key: 'days_until_due', 
      header: 'Days Until Due',
      render: (value, row) => {
        const days = Number(value);
        let className = '';
        if (row.status === 'overdue') className = 'poor';
        else if (days <= 5) className = 'warning';
        else className = 'good';
        
        return (
          <span className={`compliance-score ${className}`} style={{ fontSize: '1rem' }}>
            {days}
          </span>
        );
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          {row.status === 'draft' && (
            <button 
              className="btn btn-sm btn-success" 
              onClick={() => handleFileReturn(row.id)}
              disabled={filing === row.id}
            >
              {filing === row.id ? 'Filing...' : 'File Return'}
            </button>
          )}
          <button className="btn btn-sm btn-secondary">
            View Details
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading GST returns...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">GST Returns</h1>
            <p className="page-subtitle">Manage GST return filings and compliance</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <button className="btn btn-primary" onClick={handleCreate}>
              + Generate Return
            </button>
          </div>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Return Type</label>
          <select
            className="select"
            value={filters.return_type || ''}
            onChange={(e) => handleFilterChange('return_type', e.target.value as ReturnType)}
          >
            <option value="">All Types</option>
            {RETURN_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value as ReturnStatus)}
          >
            <option value="">All Status</option>
            {RETURN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Period From</label>
          <input
            type="month"
            className="input"
            value={filters.period_from || ''}
            onChange={(e) => handleFilterChange('period_from', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Period To</label>
          <input
            type="month"
            className="input"
            value={filters.period_to || ''}
            onChange={(e) => handleFilterChange('period_to', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable data={returns} columns={columns} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Generate GST Return</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Return Type *</label>
                  <select
                    className="form-control"
                    value={form.return_type}
                    onChange={(e) => setForm(prev => ({ ...prev, return_type: e.target.value as ReturnType }))}
                    required
                  >
                    {RETURN_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Filing Period *</label>
                  <input
                    type="month"
                    className="form-control"
                    value={form.filing_period}
                    onChange={(e) => setForm(prev => ({ ...prev, filing_period: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}