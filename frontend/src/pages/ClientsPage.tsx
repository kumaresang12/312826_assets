import { useState, useEffect } from 'react';
import { get_clients } from '../api-client';
import type { ClientResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ClientsPage() {
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const loadClients = async (searchTerm?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_clients(searchTerm ? { search: searchTerm } : {});
      setClients(res.items);
    } catch (e) {
      setError((e as Error).message || 'Failed to load clients');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadClients();
  }, []);
  const handleSearch = (value: string) => {
    setSearch(value);
    loadClients(value);
  };
  const columns: Column<ClientResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
  ];
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Clients</h1>
        <p className="page-subtitle">Manage client records</p>
      </header>
      <div className="page-content">
        <div className="filters-section">
          <div className="filter-group search">
            <label className="filter-label">Search</label>
            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
        </div>
        {error ? (
          <div className="data-table-container">
            <div className="error-state">
              <p className="error-title">Error loading clients</p>
              <p className="error-text">{error}</p>
              <button className="btn btn-primary" onClick={() => loadClients()}>Retry</button>
            </div>
          </div>
        ) : (
          <DataTable<ClientResponse>
            data={clients}
            columns={columns}
            loading={loading}
            emptyMessage="No clients found"
          />
        )}
      </div>
    </>
  );
}