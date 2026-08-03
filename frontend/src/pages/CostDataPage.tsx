import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import DataTable, { type Column } from '../components/DataTable';
import { get_cost_data, export_cost_data, get_cloud_accounts } from '../api-client';
import type { CostDataResponse, CostDataListParams, CloudAccountResponse } from '../types';
import { CLOUD_PROVIDER_OPTIONS, GROUP_BY_OPTIONS, EXPORT_FORMAT_OPTIONS } from '../types';

function CostDataPage() {
  const location = useLocation();
  const [costData, setCostData] = useState<CostDataResponse[]>([]);
  const [accounts, setAccounts] = useState<CloudAccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [summary, setSummary] = useState<any>(null);
  const [filters, setFilters] = useState<CostDataListParams>({});

  useEffect(() => {
    // Parse URL search params for initial filters
    const params = new URLSearchParams(location.search);
    const initialFilters: CostDataListParams = {};
    
    if (params.get('provider')) {
      initialFilters.provider = [params.get('provider')!];
    }
    if (params.get('account_id')) {
      initialFilters.account_id = params.get('account_id')!;
    }
    if (params.get('date_from')) {
      initialFilters.date_from = params.get('date_from')!;
    }
    if (params.get('date_to')) {
      initialFilters.date_to = params.get('date_to')!;
    }

    setFilters(initialFilters);
  }, [location.search]);

  const loadData = async (params: CostDataListParams = {}) => {
    try {
      setLoading(true);
      const result = await get_cost_data(params);
      setCostData(result.cost_records);
      setSummary(result.summary);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAccounts = async () => {
    try {
      const result = await get_cloud_accounts();
      setAccounts(result.accounts);
    } catch (e) {
      console.error('Failed to load accounts:', e);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleExport = async () => {
    try {
      setExporting(true);
      const blob = await export_cost_data({
        ...filters,
        provider: filters.provider?.[0] as any,
        format: 'csv'
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cost-data-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      setToast('Cost data exported successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const getProviderBadge = (provider: string) => {
    return <span className={`badge badge-${provider}`}>{provider.toUpperCase()}</span>;
  };

  const getValidationBadge = (status: string) => {
    const className = status === 'validated' ? 'badge-success' : 
                     status === 'pending' ? 'badge-warning' : 'badge-error';
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const handleProviderChange = (provider: string) => {
    const currentProviders = filters.provider || [];
    const newProviders = currentProviders.includes(provider)
      ? currentProviders.filter(p => p !== provider)
      : [...currentProviders, provider];
    
    setFilters({ ...filters, provider: newProviders.length > 0 ? newProviders : undefined });
  };

  const columns: Column<CostDataResponse>[] = [
    { 
      key: 'date', 
      header: 'Date', 
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'account_name', header: 'Account' },
    { key: 'cloud_provider', header: 'Provider', render: (value) => getProviderBadge(String(value)) },
    { 
      key: 'total_cost', 
      header: 'Total Cost', 
      render: (value, row) => formatCurrency(Number(value), row.currency)
    },
    { key: 'currency', header: 'Currency' },
    { key: 'validation_status', header: 'Status', render: (value) => getValidationBadge(String(value)) }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cost Data</h1>
        <p className="page-subtitle">View and analyze cloud spending data</p>
      </div>

      <div className="page-actions">
        <button onClick={handleExport} className="btn btn-primary" disabled={exporting}>
          {exporting ? 'Exporting...' : '📊 Export CSV'}
        </button>
        <button onClick={() => loadData(filters)} className="btn btn-secondary">
          🔄 Refresh
        </button>
      </div>

      {summary && (
        <div className="stats-grid" style={{ marginBottom: 'var(--spacing-lg)' }}>
          <div className="stat-card">
            <div className="stat-value">{formatCurrency(summary.total_cost)}</div>
            <div className="stat-label">Total Cost</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{formatCurrency(summary.avg_daily_cost)}</div>
            <div className="stat-label">Avg Daily Cost</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{Object.keys(summary.cost_by_provider || {}).length}</div>
            <div className="stat-label">Active Providers</div>
          </div>
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label>Account</label>
          <select 
            value={filters.account_id || ''} 
            onChange={(e) => setFilters({ ...filters, account_id: e.target.value || undefined })}
          >
            <option value="">All Accounts</option>
            {accounts.map(account => (
              <option key={account.id} value={account.id}>{account.account_name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Providers</label>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)', flexWrap: 'wrap' }}>
            {CLOUD_PROVIDER_OPTIONS.map(provider => (
              <label key={provider} className="checkbox-group">
                <input
                  type="checkbox"
                  checked={filters.provider?.includes(provider) || false}
                  onChange={() => handleProviderChange(provider)}
                />
                <span>{provider.toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label>Date From</label>
          <input 
            type="date"
            value={filters.date_from || ''} 
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label>Date To</label>
          <input 
            type="date"
            value={filters.date_to || ''} 
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label>Group By</label>
          <select 
            value={filters.group_by || ''} 
            onChange={(e) => setFilters({ ...filters, group_by: e.target.value as any })}
          >
            <option value="">No Grouping</option>
            {GROUP_BY_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setFilters({})} className="btn btn-secondary">
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
          <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        </div>
      )}

      <div className="card">
        <DataTable
          data={costData}
          columns={columns}
          loading={loading}
          emptyMessage="No cost data found for the selected filters."
        />
      </div>

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default CostDataPage;