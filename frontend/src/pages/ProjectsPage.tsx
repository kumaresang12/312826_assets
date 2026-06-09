import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_projects, get_clients, create_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectListParams, ClientResponse, ProjectCreate } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProjectCreate>({ name: '', client_id: '', status: 'active' });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [projData, clientData] = await Promise.all([get_projects(filters), get_clients()]);
        setProjects(projData.items);
        setClients(clientData.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const handleCreate = async () => {
    try {
      const created = await create_project(form);
      setProjects(prev => [created, ...prev]);
      setShowModal(false);
      setForm({ name: '', client_id: '', status: 'active' });
      setToast('Project created');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project deleted');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name', sortable: true, render: (_, row) => <span style={{ fontWeight: 500 }}>{row.name}</span> },
    { key: 'client_name', header: 'Client', sortable: true },
    { key: 'status', header: 'Status', render: (_, row) => <span style={{ padding: '4px 8px', borderRadius: 8, background: row.status === 'active' ? 'rgba(89,192,183,0.12)' : 'rgba(117,120,122,0.12)', color: row.status === 'active' ? 'var(--color-teal)' : 'var(--color-primary)', fontSize: 12 }}>{row.status}</span> },
    { key: 'created_at', header: 'Created', sortable: true, render: (_, row) => new Date(row.created_at).toLocaleDateString() },
    { key: 'id', header: '', render: (_, row) => <button onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }} style={{ background: 'none', border: 'none', color: 'var(--color-error)', cursor: 'pointer' }}>Delete</button> },
  ];

  return (
    <div className="main-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage your projects</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{ padding: '10px 20px', background: 'var(--color-secondary)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer' }}>+ Create Project</button>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <img src="/icons/svg.svg" alt="Search" className="search-icon" />
          <input type="text" className="search-input" placeholder="Search projects..." onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value, page: 1 }))} />
        </div>
        <select style={{ height: 44, padding: '0 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} onChange={(e) => setFilters(prev => ({ ...prev, client_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select style={{ height: 44, padding: '0 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div onClick={(e) => { const row = (e.target as HTMLElement).closest('tr'); if (row && row.dataset.id) navigate(`/projects/${row.dataset.id}`); }}>
        <DataTable<ProjectResponse> data={projects} columns={columns} loading={loading} emptyMessage="No projects found" />
      </div>
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 24, width: 400 }}>
            <h2 style={{ marginBottom: 16 }}>Create Project</h2>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Client *</label>
              <select value={form.client_id} onChange={(e) => setForm(prev => ({ ...prev, client_id: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }}>
                <option value="">Select client</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Description</label>
              <textarea value={form.description || ''} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid var(--color-text-secondary)', borderRadius: 8 }} rows={3} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={{ padding: '8px 16px', border: '1px solid var(--color-text-secondary)', borderRadius: 8, background: 'none', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleCreate} disabled={!form.name || !form.client_id} style={{ padding: '8px 16px', background: 'var(--color-secondary)', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer' }}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}