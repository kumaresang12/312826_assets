import { useState, useEffect } from 'react';
import { list_countries } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { CountryItem } from '../types';

export default function CountriesPage() {
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_countries();
        setCountries(res.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const columns: Column<CountryItem>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Country Name' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Countries</h1>
        <p className="page-subtitle">Available countries for selection</p>
      </div>
      <div className="card">
        {error && <p className="form-error">{error}</p>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <DataTable<CountryItem> data={countries} columns={columns} keyField="code" />
        )}
      </div>
    </div>
  );
}