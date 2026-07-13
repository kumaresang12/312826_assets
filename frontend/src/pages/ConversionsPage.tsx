import { useState, useEffect } from 'react';
import { get_conversions, delete_conversion, get_currencies } from '../api-client';
import DataTable from '../components/DataTable';
import type { ConversionResponse, ConversionListParams, CurrencyResponse } from '../types';

export default function ConversionsPage() {
  const [conversions, setConversions] = useState<ConversionResponse[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<ConversionListParams>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadCurrencies();
  }, []);

  useEffect(() => {
    loadConversions();
  }, [filters, page]);

  const loadCurrencies = async () => {
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      showToast((error as Error).message);
    }
  };

  const loadConversions = async () => {
    setLoading(true);
    try {
      const data = await get_conversions({ ...filters, page, page_size: pageSize });
      setConversions(data.conversions);
      setTotal(data.total);
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 5000);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this conversion?')) return;

    setDeleting(id);
    try {
      await delete_conversion(id);
      await loadConversions();
      showToast('Conversion deleted successfully');
    } catch (error) {
      showToast((error as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleFilterChange = (key: keyof ConversionListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({});
    setPage(1);
  };

  const exportToCsv = () => {
    const headers = ['Date', 'From Currency', 'Amount', 'To Currency', 'Converted Amount', 'Exchange Rate'];
    const csvContent = [
      headers.join(','),
      ...conversions.map(c => [
        new Date(c.created_at).toLocaleDateString(),
        c.from_currency,
        c.amount,
        c.to_currency,
        c.converted_amount,
        c.exchange_rate
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'conversion-history.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const columns = [
    {
      key: 'created_at' as keyof ConversionResponse,
      header: 'Date/Time',
      render: (value: ConversionResponse[keyof ConversionResponse]) =>
        new Date(value as string).toLocaleString()
    },
    {
      key: 'from_currency' as keyof ConversionResponse,
      header: 'From Currency'
    },
    {
      key: 'amount' as keyof ConversionResponse,
      header: 'Amount',
      render: (value: ConversionResponse[keyof ConversionResponse]) =>
        (value as number).toFixed(2)
    },
    {
      key: 'to_currency' as keyof ConversionResponse,
      header: 'To Currency'
    },
    {
      key: 'converted_amount' as keyof ConversionResponse,
      header: 'Converted Amount',
      render: (value: ConversionResponse[keyof ConversionResponse]) =>
        (value as number).toFixed(2)
    },
    {
      key: 'exchange_rate' as keyof ConversionResponse,
      header: 'Exchange Rate',
      render: (value: ConversionResponse[keyof ConversionResponse]) =>
        (value as number).toFixed(6)
    },
    {
      key: 'id' as keyof ConversionResponse,
      header: 'Actions',
      render: (value: ConversionResponse[keyof ConversionResponse], row: ConversionResponse) => (
        <button
          className="btn btn-danger"
          onClick={() => handleDelete(row.id)}
          disabled={deleting === row.id}
          style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
        >
          {deleting === row.id ? 'Deleting...' : '🗑️ Delete'}
        </button>
      )
    }
  ];

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">Conversion History</h2>
        <p className="page-subtitle">View and manage your currency conversion history</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filter Conversions</h3>
          <button className="btn btn-secondary" onClick={exportToCsv}>
            📄 Export CSV
          </button>
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">From Currency</label>
            <select
              className="form-select"
              value={filters.from_currency || ''}
              onChange={(e) => handleFilterChange('from_currency', e.target.value)}
            >
              <option value="">All currencies</option>
              {currencies.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">To Currency</label>
            <select
              className="form-select"
              value={filters.to_currency || ''}
              onChange={(e) => handleFilterChange('to_currency', e.target.value)}
            >
              <option value="">All currencies</option>
              {currencies.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-secondary" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Conversion History</h3>
          <span style={{ color: 'var(--text-muted)' }}>
            Showing {conversions.length} of {total} conversions
          </span>
        </div>

        {loading ? (
          <div className="loading">Loading conversions...</div>
        ) : (
          <>
            <DataTable data={conversions} columns={columns} />
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </button>
                <span className="pagination-info">
                  Page {page} of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}