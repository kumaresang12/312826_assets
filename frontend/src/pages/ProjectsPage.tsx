import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_projects, get_clients, create_project, toggle_project_favorite, delete_project } from '../api-client';
import type { Project, Client, ProjectCreate, ProjectListParams } from '../types';
const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProjectCreate>({ name: '', client_id: '', description: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    const res = await get_projects(params);
    setProjects(res.items);
    setLoading(false);
  };
  useEffect(() => {
    get_clients({ page_size: 100 }).then(res => setClients(res.items));
  }, []);
  useEffect(() => {
    loadProjects({ search, client_id: clientFilter || undefined, status: statusFilter as 'active' | 'archived' || undefined });
  }, [search, clientFilter, statusFilter]);
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setSearch(v), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    const created = await create_project(form);
    setProjects(prev => [created, ...prev]);
    setShowModal(false);
    setForm({ name: '', client_id: '', description: '' });
  };
  const handleFavorite = async (p: Project) => {
    const updated = await toggle_project_favorite(p.id, { is_favorite: !p.is_favorite });
    setProjects(prev => prev.map(x => x.id === updated.id ? updated : x));
  };
  const handleDelete = async (p: Project) => {
    if (!window.confirm(`Delete ${p.name}?`)) return;
    await delete_project(p.id);
    setProjects(prev => prev.filter(x => x.id !== p.id));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <p className="page-subtitle">Manage your projects</p>
      </div>
      <div className="toolbar">
        <div className="search-input-wrapper">
          <input type="text" className="search-input" placeholder="Search..." onChange={handleSearchChange} style={{ paddingLeft: '16px' }} />
        </div>
        <select className="page-size-dropdown" style={{ width: '150px' }} value={clientFilter} onChange={e => setClientFilter(e.target.value)}>
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="page-size-dropdown" style={{ width: '120px' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
        <button className="retry-btn" onClick={() => setShowModal(true)}>Create Project</button>
      </div>
      {loading ? <div className="loading-screen">Loading...</div> : (
        <div className="table-container">
          <div className="table-header" style={{ gridTemplateColumns: '1fr 1fr 100px 80px 80px 60px' }}>
            <div className="table-header-cell">Name</div>
            <div className="table-header-cell">Client</div>
            <div className="table-header-cell">Status</div>
            <div className="table-header-cell">Tasks</div>
            <div className="table-header-cell">Favorite</div>
            <div className="table-header-cell">Actions</div>
          </div>
          {projects.map(p => (
            <div key={p.id} className="table-row" style={{ gridTemplateColumns: '1fr 1fr 100px 80px 80px 60px', cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
              <div className="cell-client">{p.name}</div>
              <div className="cell-text">{p.client_name}</div>
              <div><span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '12px', background: p.status === 'active' ? 'var(--color-completed-bg)' : 'var(--color-warning)', color: p.status === 'active' ? 'var(--color-surface)' : 'var(--color-primary)' }}>{p.status}</span></div>
              <div className="cell-text">{p.task_count}</div>
              <div><button onClick={e => { e.stopPropagation(); handleFavorite(p); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <svg width="20" height="20" viewBox="0 0 20 20" fill={p.is_favorite ? '#59C0B7' : 'none'} stroke="#59C0B7" strokeWidth="2"><path d="M10 3L12 7L16 8L13 11L14 16L10 14L6 16L7 11L4 8L8 7L10 3Z" /></svg>
              </button></div>
              <div><button onClick={e => { e.stopPropagation(); handleDelete(p); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)' }}>Delete</button></div>
            </div>
          ))}
        </div>
      )}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 500 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', width: '400px' }}>
            <h2 style={{ marginBottom: '16px' }}>Create Project</h2>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Name *" className="search-input" style={{ marginBottom: '12px', paddingLeft: '16px' }} />
            <select value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value })} className="page-size-dropdown" style={{ width: '100%', height: '44px', marginBottom: '12px' }}>
              <option value="">Select Client *</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description" style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--color-text-secondary)', marginBottom: '12px' }} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={handleCreate} disabled={!form.name || !form.client_id} className="retry-btn">Create</button>
              <button onClick={() => setShowModal(false)} style={{ padding: '8px 16px', background: 'white', border: '1px solid var(--color-text-secondary)', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ProjectsPage;