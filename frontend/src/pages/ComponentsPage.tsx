import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, list_projects, create_component, update_component, delete_component } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, ComponentType, Complexity, ProjectResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-teal',
  tested: 'pill-yellow',
  verified: 'pill-green',
};
const typeColors: Record<ComponentType, string> = {
  page: 'pill-purple',
  component: 'pill-blue',
  service: 'pill-green',
  directive: 'pill-orange',
  pipe: 'pill-pink',
};
const complexityColors: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-red',
};
export default function ComponentsPage() {
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    project_id: searchParams.get('project_id') || undefined,
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    component_type: undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ project_id: '', name: '', component_type: 'component', angular_path: '' });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const [compData, projData] = await Promise.all([list_components(params), list_projects()]);
      setComponents(compData.items);
      setProjects(projData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_component(form);
      setComponents((prev) => [created, ...prev]);
      setShowModal(false);
      setForm({ project_id: '', name: '', component_type: 'component', angular_path: '' });
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingComponent) return;
    setSaving(true);
    try {
      const updated = await update_component(editingComponent.id, editForm);
      setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingComponent(null);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents((prev) => prev.filter((c) => c.id !== id));
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (comp: ComponentResponse, newStatus: ComponentStatus) => {
    setStatusDropdown(null);
    try {
      const updated = await update_component(comp.id, { status: newStatus });
      setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'project_name', header: 'Project' },
    {
      key: 'component_type',
      header: 'Type',
      render: (val) => <span className={`pill ${typeColors[val as ComponentType]}`}>{val}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${statusColors[row.status]}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-options">
              {COMPONENT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-option" onClick={(e) => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (val) => val ? <span className={`pill ${complexityColors[val as Complexity]}`}>{val}</span> : '-',
    },
    { key: 'assigned_to', header: 'Assigned To', render: (val) => val || '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Component</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          defaultValue={filters.search}
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, project_id: e.target.value || undefined }))}
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value as ComponentStatus || undefined }))}
        >
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.component_type || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, component_type: e.target.value as ComponentType || undefined }))}
        >
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={components}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => { setEditingComponent(row); setEditForm({ name: row.name, vue_path: row.vue_path || '', status: row.status, complexity: row.complexity || undefined, dependencies: row.dependencies || '', notes: row.notes || '', assigned_to: row.assigned_to || '' }); }}>✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Component</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Project</label>
                <select className="form-select" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                  {COMPONENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vue Path</label>
                <input className="form-input" value={form.vue_path || ''} onChange={(e) => setForm({ ...form, vue_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity || undefined })}>
                  <option value="">Select complexity</option>
                  {COMPLEXITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={form.dependencies || ''} onChange={(e) => setForm({ ...form, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.project_id || !form.name || !form.angular_path}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editingComponent && (
        <div className="modal-overlay" onClick={() => setEditingComponent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-icon" onClick={() => setEditingComponent(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vue Path</label>
                <input className="form-input" value={editForm.vue_path || ''} onChange={(e) => setEditForm({ ...editForm, vue_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as Complexity || undefined })}>
                  <option value="">Select complexity</option>
                  {COMPLEXITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input className="form-input" value={editForm.dependencies || ''} onChange={(e) => setEditForm({ ...editForm, dependencies: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingComponent(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}