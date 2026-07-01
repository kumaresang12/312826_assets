import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_entities, list_projects, create_entity, update_entity, delete_entity } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { EntityResponse, EntityCreate, EntityUpdate, EntityListParams, MigrationStatus, ProjectResponse } from '../types';
import { MIGRATION_STATUS_OPTIONS } from '../types';

const migrationPillClass = (s: MigrationStatus) => {
  switch (s) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'migrated': return 'pill pill-yellow';
    case 'verified': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
};

export default function EntitiesPage() {
  const [searchParams] = useSearchParams();
  const [entities, setEntities] = useState<EntityResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EntityListParams>({
    search: '',
    project_id: searchParams.get('project_id') || undefined,
    migration_status: (searchParams.get('migration_status') as MigrationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editEntity, setEditEntity] = useState<EntityResponse | null>(null);
  const [form, setForm] = useState<EntityCreate>({ project_id: '', cpp_class_name: '', laravel_model_name: '', table_name: '', migration_status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [inlineEdit, setInlineEdit] = useState<string | null>(null);

  const loadData = async (params: EntityListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [entitiesRes, projectsRes] = await Promise.all([list_entities(params), list_projects({ page_size: 100 })]);
      setEntities(entitiesRes.items);
      setTotal(entitiesRes.total);
      setProjects(projectsRes.items);
    } catch (e) {
      setError((e as Error).message);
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
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditEntity(null);
    setForm({ project_id: filters.project_id || '', cpp_class_name: '', laravel_model_name: '', table_name: '', migration_status: 'pending' });
    setModalOpen(true);
  };

  const openEdit = (e: EntityResponse) => {
    setEditEntity(e);
    setForm({
      project_id: e.project_id,
      cpp_class_name: e.cpp_class_name,
      laravel_model_name: e.laravel_model_name,
      table_name: e.table_name,
      cpp_code_snippet: e.cpp_code_snippet || '',
      laravel_code_snippet: e.laravel_code_snippet || '',
      migration_status: e.migration_status,
      notes: e.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editEntity) {
        const data: EntityUpdate = {
          cpp_class_name: form.cpp_class_name,
          laravel_model_name: form.laravel_model_name,
          table_name: form.table_name,
          cpp_code_snippet: form.cpp_code_snippet,
          laravel_code_snippet: form.laravel_code_snippet,
          migration_status: form.migration_status,
          notes: form.notes,
        };
        await update_entity(editEntity.id, data);
        setToast('Entity updated');
      } else {
        await create_entity(form);
        setToast('Entity created');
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
    if (!window.confirm('Delete this entity?')) return;
    try {
      await delete_entity(id);
      setToast('Entity deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleInlineStatusChange = async (entity: EntityResponse, newStatus: MigrationStatus) => {
    setInlineEdit(null);
    try {
      await update_entity(entity.id, { migration_status: newStatus });
      setEntities(prev => prev.map(e => e.id === entity.id ? { ...e, migration_status: newStatus } : e));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<EntityResponse>[] = [
    { key: 'cpp_class_name', header: 'C++ Class' },
    { key: 'laravel_model_name', header: 'Laravel Model' },
    { key: 'table_name', header: 'Table' },
    { key: 'migration_status', header: 'Status', render: (v, row) => (
      <div className="inline-status">
        <span className={migrationPillClass(v as MigrationStatus)} onClick={() => setInlineEdit(row.id)} style={{ cursor: 'pointer' }}>
          {String(v).replace('_', ' ')}
        </span>
        {inlineEdit === row.id && (
          <div className="status-dropdown">
            {MIGRATION_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-option" onClick={() => handleInlineStatusChange(row, s)}>
                {s.replace('_', ' ')}
              </div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'test_count', header: 'Tests' },
    { key: 'project_name', header: 'Project' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Entities</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Entity</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search entities..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.migration_status || ''}
          onChange={e => setFilters(f => ({ ...f, migration_status: e.target.value as MigrationStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : entities.length === 0 ? (
          <div className="empty-state">
            <p>No entities found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Create First Entity</button>
          </div>
        ) : (
          <>
            <DataTable
              data={entities}
              columns={columns}
              getRowId={e => e.id}
              actions={e => (
                <div className="actions">
                  <button className="btn btn-icon" onClick={() => openEdit(e)} title="Edit">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="btn btn-icon" onClick={() => handleDelete(e.id)} title="Delete">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {entities.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={entities.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editEntity ? 'Edit Entity' : 'New Entity'}</h3>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Project</label>
                <select className="form-select" value={form.project_id} onChange={e => setForm(f => ({ ...f, project_id: e.target.value }))} disabled={!!editEntity}>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">C++ Class Name</label>
                <input className="form-input" value={form.cpp_class_name} onChange={e => setForm(f => ({ ...f, cpp_class_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Laravel Model Name</label>
                <input className="form-input" value={form.laravel_model_name} onChange={e => setForm(f => ({ ...f, laravel_model_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Table Name</label>
                <input className="form-input" value={form.table_name} onChange={e => setForm(f => ({ ...f, table_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">C++ Code Snippet</label>
                <textarea className="form-textarea code" value={form.cpp_code_snippet || ''} onChange={e => setForm(f => ({ ...f, cpp_code_snippet: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Laravel Code Snippet</label>
                <textarea className="form-textarea code" value={form.laravel_code_snippet || ''} onChange={e => setForm(f => ({ ...f, laravel_code_snippet: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Migration Status</label>
                <select className="form-select" value={form.migration_status} onChange={e => setForm(f => ({ ...f, migration_status: e.target.value as MigrationStatus }))}>
                  {MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.project_id || !form.cpp_class_name || !form.laravel_model_name || !form.table_name}>
                {saving ? 'Saving...' : editEntity ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}