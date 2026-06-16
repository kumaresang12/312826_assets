import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProjectResponse, ClientResponse } from '../types';
import { get_projects, get_clients } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>('');
  const [clientFilter, setClientFilter] = useState<string | null>(null);

  const fetchProjects = async (searchVal: string, clientId: string | null) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: { search?: string; client_id?: string } = {};
      if (searchVal) params.search = searchVal;
      if (clientId) params.client_id = clientId;
      const res = await get_projects(params);
      setProjects(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadInitialData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [projectsRes, clientsRes] = await Promise.all([
          get_projects(),
          get_clients()
        ]);
        setProjects(projectsRes.items);
        setClients(clientsRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setIsLoading(false);
      }
    };
    loadInitialData();
  }, []);

  const handleSearch = (value: string) => {
    setSearch(value);
    fetchProjects(value, clientFilter);
  };

  const handleClientFilter = (value: string) => {
    const clientId = value === '' ? null : value;
    setClientFilter(clientId);
    fetchProjects(search, clientId);
  };

  const handleRowClick = (row: ProjectResponse) => {
    navigate(`/projects/${row.id}`);
  };

  const getBadgeStyle = (status: string): React.CSSProperties => {
    const colors: Record<string, string> = {
      active: '#10B981',
      completed: '#3B82F6',
      archived: '#6B7280'
    };
    return {
      display: 'inline-block',
      padding: '4px 12px',
      borderRadius: 'var(--radius-full)',
      backgroundColor: colors[status] || '#6B7280',
      color: '#FFFFFF',
      fontSize: 'var(--font-size-sm)',
      fontWeight: 500,
      textTransform: 'capitalize' as const
    };
  };

  const columns: Column<ProjectResponse>[] = [
    {
      key: 'name',
      header: 'Project Name'
    },
    {
      key: 'client_name',
      header: 'Client'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span style={getBadgeStyle(String(value))}>
          {String(value)}
        </span>
      )
    }
  ];

  return (
    <main className="page-content" style={{
      padding: 'var(--space-6)',
      height: '100%',
      overflowY: 'auto'
    }}>
      <div className="page-header" style={{
        marginBottom: 'var(--space-6)'
      }}>
        <h1 style={{
          fontFamily: 'var(--font-inter)',
          fontSize: '24px',
          fontWeight: 500,
          color: 'var(--color-accent)',
          letterSpacing: '-0.5px'
        }}>
          Projects
        </h1>
      </div>

      <div className="toolbar" style={{
        display: 'flex',
        gap: 'var(--space-4)',
        marginBottom: 'var(--space-6)',
        flexWrap: 'wrap'
      }}>
        <input
          type="text"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          style={{
            flex: 1,
            minWidth: '200px',
            maxWidth: '320px',
            height: '40px',
            padding: '0 var(--space-4)',
            border: '1px solid var(--color-success)',
            borderRadius: 'var(--radius-md)',
            fontFamily: 'var(--font-inter)',
            fontSize: 'var(--font-size-base)',
            color: 'var(--color-accent)',
            background: 'var(--color-primary)',
            outline: 'none'
          }}
        />
        <select
          value={clientFilter || ''}
          onChange={(e) => handleClientFilter(e.target.value)}
          style={{
            minWidth: '180px',
            height: '40px',
            padding: '0 var(--space-4)',
            border: '1px solid var(--color-success)',
            borderRadius: 'var(--radius-md)',
            fontFamily: 'var(--font-inter)',
            fontSize: 'var(--font-size-base)',
            color: 'var(--color-accent)',
            background: 'var(--color-primary)',
            outline: 'none',
            cursor: 'pointer'
          }}
        >
          <option value="">All Clients</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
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
            onClick={() => fetchProjects(search, clientFilter)}
            style={{
              background: 'var(--color-bg)',
              color: 'var(--color-primary)',
              border: 'none',
              padding: 'var(--space-2) var(--space-4)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              fontFamily: 'var(--font-inter)',
              fontSize: 'var(--font-size-sm)'
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div className="data-table-wrapper" style={{
        background: 'var(--color-primary)',
        borderRadius: 'var(--radius-xl)',
        boxShadow: '0px 2px 8px 0px rgba(0, 0, 0, 0.08)',
        overflow: 'hidden'
      }}>
        {isLoading ? (
          <div className="skeleton-container" style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
            padding: 'var(--space-4)'
          }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-row" style={{
                height: '48px',
                borderRadius: '4px',
                background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
                backgroundSize: '200% 100%',
                animation: 'skeleton-pulse 1.5s infinite'
              }} />
            ))}
          </div>
        ) : !error && projects.length === 0 ? (
          <div className="empty-state" style={{
            textAlign: 'center',
            padding: 'var(--space-16) var(--space-4)',
            color: 'var(--color-secondary)'
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>No projects found</p>
            <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)' }}>
              Try adjusting your filters or create your first one to get started.
            </p>
          </div>
        ) : (
          <DataTable<ProjectResponse>
            columns={columns}
            data={projects}
            onRowClick={handleRowClick}
          />
        )}
      </div>
    </main>
  );
}