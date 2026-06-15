import { useState, useEffect } from 'react';
import { get_projects, get_clients } from '../api-client';
import type { ProjectResponse, ClientResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const loadClients = async () => {
    try {
      const res = await get_clients();
      setClients(res.items);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  };
  const loadProjects = async (searchTerm?: string, clientId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params: { search?: string; client_id?: string } = {};
      if (searchTerm) params.search = searchTerm;
      if (clientId) params.client_id = clientId;
      const res = await get_projects(params);
      setProjects(res.items);
    } catch (e) {
      setError((e as Error).message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadClients();
    loadProjects();
  }, []);
  const handleSearch = (value: string) => {
    setSearch(value);
    loadProjects(value, clientFilter);
  };
  const handleClientFilter = (value: string) => {
    setClientFilter(value);
    loadProjects(search, value);
  };
  const getClientName = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    return client?.name || clientId;
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'client_id',
      header: 'Client',
      render: (value) => getClientName(String(value)),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
  ];
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Manage project records</p>
      </header>
      <div className="page-content">
        <div className="filters-section">
          <div className="filter-group search">
            <label className="filter-label">Search</label>
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Client</label>
            <select value={clientFilter} onChange={(e) => handleClientFilter(e.target.value)}>
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>
        {error ? (
          <div className="data-table-container">
            <div className="error-state">
              <p className="error-title">Error loading projects</p>
              <p className="error-text">{error}</p>
              <button className="btn btn-primary" onClick={() => loadProjects()}>Retry</button>
            </div>
          </div>
        ) : (
          <DataTable<ProjectResponse>
            data={projects}
            columns={columns}
            loading={loading}
            emptyMessage="No projects found"
          />
        )}
      </div>
    </>
  );
}