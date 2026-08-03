import { useState, useEffect } from 'react';
import { get_currencies } from '../api-client';
import DataTable from '../components/DataTable';
import type { Currency } from '../types';

function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    setLoading(true);
    try {
      const data = await get_currencies();
      setCurrencies(data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const filteredCurrencies = currencies.filter(currency => {
    const searchLower = searchTerm.toLowerCase();
    return currency.code.toLowerCase().includes(searchLower) ||
           currency.name.toLowerCase().includes(searchLower);
  });

  const columns = [
    {
      key: 'flag_emoji' as keyof Currency,
      header: 'Flag',
      render: (value: string | undefined) => (
        <span style={{ fontSize: '1.5rem' }}>{value || '🏳️'}</span>
      ),
    },
    {
      key: 'code' as keyof Currency,
      header: 'Code',
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      key: 'name' as keyof Currency,
      header: 'Name',
    },
    {
      key: 'symbol' as keyof Currency,
      header: 'Symbol',
      render: (value: string) => (
        <span style={{ 
          fontFamily: 'monospace', 
          background: 'var(--surface-secondary)', 
          padding: '0.25rem 0.5rem',
          borderRadius: 'var(--radius)',
          fontSize: '0.875rem'
        }}>
          {value}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Supported Currencies</h1>
        <p className="page-subtitle">Complete list of all currencies available for conversion</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ maxWidth: '400px' }}>
          <label className="form-label">Search Currencies</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by code or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <p style={{ color: 'var(--text-secondary)' }}>
          Showing {filteredCurrencies.length} of {currencies.length} currencies
        </p>
      </div>

      <DataTable
        data={filteredCurrencies}
        columns={columns}
        loading={loading}
        emptyMessage="No currencies found matching your search."
      />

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

export default CurrenciesPage;