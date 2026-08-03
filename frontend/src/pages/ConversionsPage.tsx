import { useState, useEffect } from 'react';
import { get_conversions, delete_conversion, get_currencies } from '../api-client';
import DataTable from '../components/DataTable';
import type { Conversion, ConversionsListParams, Currency } from '../types';

function ConversionsPage() {
  const [conversions, setConversions] = useState<Conversion[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [filters, setFilters] = useState<ConversionsListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc',
  });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  useEffect(() => {
    loadConversions();
  }, [filters]);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadConversions = async () => {
    setLoading(true);
    try {
      const data = await get_conversions(filters);
      setConversions(data.items);
      setTotal(data.total);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this conversion?')) return;
    
    setDeleting(id);
    try {
      await delete_conversion(id);
      setToast('Conversion deleted successfully');
      loadConversions();
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleFilterChange = (key: keyof ConversionsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1,
    }));
  };

  const clearFilters = () => {
    setFilters({
      page: 1,
      page_size: 20,
      sort_by: 'created_at',
      order: 'desc',
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    const currencyData = currencies.find(c => c.code === currency);
    return `${currencyData?.symbol || currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
  };

  const columns = [
    {
      key: 'created_at' as keyof Conversion,
      header: 'Date/Time',
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      key: 'from_currency' as keyof Conversion,
      header: 'From Currency',
      render: (value: string) => {
        const currency = currencies.find(c => c.code === value);
        return currency ? `${currency.flag_emoji || ''} ${value}` : value;
      },
    },
    {
      key: 'amount' as keyof Conversion,
      header: 'Amount',
      render: (value: number, row: Conversion) => formatCurrency(value, row.from_currency),
    },
    {
      key: 'to_currency' as keyof Conversion,
      header: 'To Currency',
      render: (value: string) => {
        const currency = currencies.find(c => c.code === value);
        return currency ? `${currency.flag_emoji || ''} ${value}` : value;
      },
    },
    {
      key: 'converted_amount' as keyof Conversion,
      header: 'Converted Amount',
      render: (value: number, row: Conversion) => formatCurrency(value, row.to_currency),
    },
    {
      key: 'exchange_rate' as keyof Conversion,
      header: 'Exchange Rate',
      render: (value: number) => value.toFixed(6),
    },
    {
      key: 'id' as keyof Conversion,
      header: 'Actions',
      render: (value: string) => (
        <button
          className="btn btn-danger btn-sm btn-icon"
          onClick={() => handleDelete(value)}
          disabled={deleting === value}
          title="Delete"
        >
          {deleting === value ? <span className="spinner"></span> : '🗑️'}
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Conversion History</h1>
        <p className="page-subtitle">View and manage your currency conversion history</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">From Currency</label>
          <select
            className="form-select"
            value={filters.from_currency || ''}
            onChange={(e) => handleFilterChange('from_currency', e.target.value)}
          >
            <option value="">All currencies</option>
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">To Currency</label>
          <select
            className="form-select"
            value={filters.to_currency || ''}
            onChange={(e) => handleFilterChange('to_currency', e.target.value)}
          >
            <option value="">All currencies</option>
            {currencies.map(currency => (
              <option key={currency.code} value={currency.code}>
                {currency.flag_emoji ? `${currency.flag_emoji} ` : ''}{currency.code} - {currency.name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">&nbsp;</label>
          <button className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)' }}>
          Showing {conversions.length} of {total} conversions
        </p>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <select
            className="form-select"
            value={filters.page_size}
            onChange={(e) => setFilters(prev => ({ ...prev, page_size: Number(e.target.value), page: 1 }))}
            style={{ width: 'auto' }}
          >
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
          </select>
        </div>
      </div>

      <DataTable
        data={conversions}
        columns={columns}
        loading={loading}
        emptyMessage="No conversions found. Start converting currencies to see your history here."
      />

      {total > (filters.page_size || 20) && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button
            className="btn btn-secondary"
            disabled={filters.page === 1}
            onClick={() => setFilters(prev => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
          >
            Previous
          </button>
          <span style={{ padding: '0.75rem 1rem', color: 'var(--text-secondary)' }}>
            Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}
          </span>
          <button
            className="btn btn-secondary"
            disabled={filters.page === Math.ceil(total / (filters.page_size || 20))}
            onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button 
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: 'white', marginLeft: '1rem', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default ConversionsPage;