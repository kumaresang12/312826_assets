import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_projects, get_clients, BASE } from '../api-client';
import type { ProjectResponse, ClientResponse } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('name');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');

  const fetchProjects = async (searchVal?: string, clientId?: string | null) => {
    try {
      const data = await get_projects(searchVal || undefined, clientId || undefined);
      setProjects(data.items);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const fetchClients = async () => {
    try {
      const data = await get_clients();
      setClients(data.items);
    } catch (e) {
      console.error('Failed to load clients:', e);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        await Promise.all([fetchProjects(), fetchClients()]);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      fetchProjects(search, clientFilter);
    }
  }, [search, clientFilter]);

  const handleSearch = (value: string) => {
    setSearch(value);
  };

  const handleClientFilter = (value: string) => {
    setClientFilter(value || null);
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setOrder('asc');
    }
  };

  const sortedProjects = [...projects].sort((a, b) => {
    let aVal: string = '';
    let bVal: string = '';
    if (sortBy === 'name') {
      aVal = a.name;
      bVal = b.name;
    } else if (sortBy === 'client_name') {
      aVal = a.client_name;
      bVal = b.client_name;
    } else if (sortBy === 'status') {
      aVal = a.status || '';
      bVal = b.status || '';
    }
    const cmp = aVal.localeCompare(bVal);
    return order === 'asc' ? cmp : -cmp;
  });

  const handleRowClick = (row: ProjectResponse) => {
    navigate(`/projects/${row.id}`);
  };

  const getStatusBadgeStyle = (status?: string) => {
    const colors: Record<string, string> = {
      active: '#10B981',
      completed: '#3B82F6',
      archived: '#6B7280'
    };
    return {
      display: 'inline-block',
      padding: '4px 12px',
      borderRadius: '12px',
      fontSize: '12px',
      fontWeight: 500,
      color: '#FFFFFF',
      background: colors[status || ''] || '#6B7280',
      textTransform: 'capitalize' as const
    };
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name',
      render: (value) => (
        <span style={{ color: 'var(--color-bg)', fontWeight: 500, cursor: 'pointer' }}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'client_name',
      header: 'Client',
      render: (value) => <span>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span style={getStatusBadgeStyle(value as string)}>
          {String(value || 'active')}
        </span>
      )
    }
  ];

  return (
    <Layout>
      <div className="page-content">
        <div className="page-header" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 'var(--space-6)'
        }}>
          <h1 style={{
            fontFamily: 'var(--font-inter)',
            fontSize: '28px',
            fontWeight: 500,
            letterSpacing: '-0.84px',
            color: 'var(--color-accent)'
          }}>Projects</h1>
          <button
            onClick={() => navigate('/projects/new')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-4)',
              background: 'linear-gradient(70deg, #46AFB8, #D9A439)',
              border: 'none',
              borderRadius: '8px',
              color: '#FFFFFF',
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'opacity 0.2s ease'
            }}
          >
            <img src={`${BASE}/icons/plus.svg`} alt="Create" style={{ width: 16, height: 16, filter: 'brightness(0) invert(1)' }} />
            Create Project
          </button>
        </div>
        <div className="toolbar" style={{
          display: 'flex',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
          flexWrap: 'wrap'
        }}>
          <div style={{
            position: 'relative',
            flex: '1 1 300px',
            maxWidth: '400px'
          }}>
            <img
              src={`${BASE}/icons/search-lg.svg`}
              alt="Search"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '18px',
                height: '18px',
                opacity: 0.5
              }}
            />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              style={{
                width: '100%',
                height: '40px',
                padding: '0 var(--space-4) 0 40px',
                border: '1px solid var(--color-success)',
                borderRadius: '8px',
                fontFamily: 'var(--font-inter)',
                fontSize: '14px',
                color: 'var(--color-accent)',
                background: 'var(--color-primary)',
                outline: 'none'
              }}
            />
          </div>
          <select
            value={clientFilter || ''}
            onChange={(e) => handleClientFilter(e.target.value)}
            style={{
              height: '40px',
              padding: '0 var(--space-4)',
              border: '1px solid var(--color-success)',
              borderRadius: '8px',
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
              color: 'var(--color-accent)',
              background: 'var(--color-primary)',
              minWidth: '180px',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="">All Clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name}</option>
            ))}
          </select>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            marginBottom: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{error}</span>
            <button
              onClick={() => {
                setError(null);
                setIsLoading(true);
                Promise.all([fetchProjects(search, clientFilter), fetchClients()])
                  .finally(() => setIsLoading(false));
              }}
              style={{
                padding: 'var(--space-1) var(--space-3)',
                background: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              Retry
            </button>
          </div>
        )}
        {isLoading && (
          <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '48px',
                borderRadius: '4px',
                background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        )}
        {!isLoading && !error && projects.length === 0 && (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-text-secondary)'
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              margin: '0 auto var(--space-4)',
              borderRadius: '50%',
              background: 'var(--color-success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <img src={`${BASE}/icons/folder-check.svg`} alt="No projects" style={{ width: 32, height: 32, opacity: 0.5 }} />
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-accent)' }}>No projects found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-secondary)' }}>
              Try adjusting your filters or create your first project to get started.
            </p>
          </div>
        )}
        {!isLoading && !error && projects.length > 0 && (
          <div className="data-table-wrapper" style={{
            background: 'var(--color-primary)',
            borderRadius: '12px',
            border: '1px solid var(--color-success)',
            overflow: 'hidden'
          }}>
            <style>{`
              .data-table {
                width: 100%;
                border-collapse: collapse;
              }
              .data-table th {
                text-align: left;
                padding: var(--space-4);
                font-family: var(--font-graphik);
                font-size: 12px;
                font-weight: 500;
                letter-spacing: -0.36px;
                color: var(--color-secondary);
                background: var(--color-error);
                border-bottom: 1px solid var(--color-success);
              }
              .data-table th.sortable {
                cursor: pointer;
              }
              .data-table th.sortable:hover {
                background: var(--color-success);
              }
              .data-table td {
                padding: var(--space-4);
                font-family: var(--font-graphik);
                font-size: 14px;
                color: var(--color-accent);
                border-bottom: 1px solid var(--color-success);
              }
              .data-table tbody tr.clickable {
                cursor: pointer;
                transition: background 0.15s ease;
              }
              .data-table tbody tr.clickable:hover {
                background: rgba(70, 175, 184, 0.05);
              }
              .data-table tbody tr:last-child td {
                border-bottom: none;
              }
              .table-wrap {
                overflow-x: auto;
              }
            `}</style>
            <DataTable<ProjectResponse>
              columns={columns}
              data={sortedProjects}
              sortBy={sortBy}
              order={order}
              onSort={handleSort}
              onRowClick={handleRowClick}
              emptyMessage="No projects found."
            />
          </div>
        )}
      </div>
    </Layout>
  );
}