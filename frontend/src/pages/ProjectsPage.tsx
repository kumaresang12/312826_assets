import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectListResponse } from '../types';
import { PROJECT_STATUS_OPTIONS, FRAMEWORK_OPTIONS } from '../types';

function getStatusPillClass(status: string): string {
  switch (status) {
    case 'active': return 'pill pill-green';
    case 'archived': return 'pill pill-gray';
    case 'draft': return 'pill pill-blue';
    default: return 'pill';
  }
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ProjectListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({
    name: '', description: '', framework: 'react', node_version: '18', repository_url: '',
    build_command: 'npm run build', output_directory: 'dist', status: 'draft'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const result = await list_projects(params);
      setData(result);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      name: '', description: '', framework: 'react', node_version: '18', repository_url: '',
      build_command: 'npm run build', output_directory: 'dist', status: 'draft'
    });
    setModalOpen(true);
  };

  const openEditModal = (item: Project) => {
    setEditItem(item);
    setForm({
      name: item.name, description: item.description || '', framework: item.framework,
      node_version: item.node_version, repository_url: item.repository_url,
      build_command: item.build_command, output_directory: item.output_directory, status: item.status
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated: ProjectUpdate = { ...form };
        await update_project(editItem.id, updated);
        setToast('Project updated successfully');
      } else {
        await create_project(form);
        setToast('Project created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await delete_project(id);
      setToast('Project deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { key: 'framework', header: 'Framework', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'node_version', header: 'Node', render: v => `v${v}` },
    { key: 'status', header: 'Status', render: v => <span className={getStatusPillClass(String(v))}>{String(v)}</span> },
    { key: 'repository_url', header: 'Repository', render: v => v ? <a href={String(v)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>View</a> : '-' },
    { key: 'updated_at', header: 'Updated', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search projects..."
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as ProjectListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select
            className="filter-select"
            value={filters.framework || ''}
            onChange={e => setFilters(prev => ({ ...prev, framework: e.target.value as ProjectListParams['framework'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data?.items || []}
          columns={columns}
          loading={loading}
          emptyMessage="No projects found"
          onRowClick={row => navigate(`/projects/${row.id}`)}
          actions={row => (
            <>
              <button className="action-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
              <button className="action-btn" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
        {data && data.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Page {data.page} of {data.total_pages} ({data.total} items)
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={data.page <= 1}
                onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}
              >Previous</button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={data.page >= data.total_pages}
                onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
              >Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(prev => ({ ...prev, description: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Framework <span className="required">*</span></label>
                  <select className="form-select" required value={form.framework} onChange={e => setForm(prev => ({ ...prev, framework: e.target.value as ProjectCreate['framework'] }))}>
                    {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Node Version <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.node_version} onChange={e => setForm(prev => ({ ...prev, node_version: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Repository URL <span className="required">*</span></label>
                  <input type="url" className="form-input" required value={form.repository_url} onChange={e => setForm(prev => ({ ...prev, repository_url: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Build Command <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.build_command} onChange={e => setForm(prev => ({ ...prev, build_command: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Output Directory <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.output_directory} onChange={e => setForm(prev => ({ ...prev, output_directory: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'draft'} onChange={e => setForm(prev => ({ ...prev, status: e.target.value as ProjectCreate['status'] }))}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}