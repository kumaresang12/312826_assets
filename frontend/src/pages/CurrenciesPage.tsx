import { useState, useEffect } from 'react';
import { get_currencies } from '../api-client';
import type { CurrencyResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CurrenciesPage() {
  const [currencies, setCurrencies] = useState<CurrencyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_currencies();
        setCurrencies(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const columns: Column<CurrencyResponse>[] = [
    { key: 'flag_emoji', header: '', render: v => <span style={{ fontSize: '1.5rem' }}>{v || '🏳️'}</span> },
    { key: 'code', header: 'Code', render: v => <strong>{String(v)}</strong> },
    { key: 'name', header: 'Name' },
    { key: 'symbol', header: 'Symbol' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Supported Currencies</h1>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" /></div>
        ) : error ? (
          <div className="error-text">{error}</div>
        ) : (
          <DataTable data={currencies} columns={columns} keyField="code" />
        )}
      </div>
    </div>
  );
}