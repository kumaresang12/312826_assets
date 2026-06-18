import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_waves } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, Complexity, WaveResponse, ComponentListParams } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const getStatusPillClass = (status: ComponentStatus) => {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'migrated': return 'pill pill-green';
    case 'verified': return 'pill pill-purple';
    case 'rollback': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
const getComplexityPillClass = (complexity: Complexity) => {
  switch (complexity) {
    case 'low': return 'pill pill-green';
    case 'medium': return 'pill pill-yellow';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
};
export default function ComponentsPage() {
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    wave_id: '',
    status: searchParams.get('status') as ComponentStatus || undefined,
    complexity: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    angular_path: '',
    react_path: '',
    wave_id: '',
    complexity: 'low',
    status: 'pending',
    priority_score: 50,
    dependencies: '',
    test_coverage: 0,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: ComponentListParams = {};
      if (params.search) cleanParams.search = params.search;
      if (params.wave_id) cleanParams.wave_id = params.wave_id;
      if (params.status) cleanParams.status = params.status;
      if (params.complexity) cleanParams.complexity = params.complexity;
      if (params.page) cleanParams.page = params.page;
      if (params.page_size) cleanParams.page_size = params.page_size;
      const data = await list_components(cleanParams);
      setComponents(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadWaves = async () => {
    try {
      const data = await list_waves();
      setWaves(data);
    } catch (e) {
      console.error('Failed to load waves:', e);
    }
  };
  useEffect(() => {
    loadWaves();
  }, []);
  useEffect(() => {
    loadComponents(filters);
  }, [filters.wave_id, filters.status, filters.complexity, filters.page]);
  useEffect(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadComponents(filters);
    }, 300);
    setDebounceTimer(timer);
    return () => clearTimeout(timer);
  }, [filters.search]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingComponent(null);
    setForm({
      name: '',
      description: '',
      angular_path: '',
      react_path: '',
      wave_id: '',
      complexity: 'low',
      status: 'pending',
      priority_score: 50,
      dependencies: '',
      test_coverage: 0,
      notes: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (component: ComponentResponse) => {
    setEditingComponent(component);
    setForm({
      name: component.name,
      description: component.description || '',
      angular_path: component.angular_path,
      react_path: component.react_path || '',
      wave_id: component.wave_id || '',
      complexity: component.complexity,
      status: component.status,
      priority_score: component.priority_score,
      dependencies: component.dependencies || '',
      test_coverage: component.test_coverage || 0,
      notes: component.notes || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const submitData = {
        ...form,
        wave_id: form.wave_id || undefined,
      };
      if (editingComponent) {
        const updateData: ComponentUpdate = submitData;
        const updated = await update_component(editingComponent.id, updateData);
        setComponents(components.map(c => c.id === updated.id ? updated : c));
        setToast('Component updated successfully');
      } else {
        const created = await create_component(submitData);
        setComponents([...components, created]);
        setToast('Component created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'angular_path', header: 'Angular Path' },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (value) => <span className={getComplexityPillClass(value as Complexity)}>{value}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getStatusPillClass(value as ComponentStatus)}>{value}</span>,
    },
    { key: 'priority_score', header: 'Priority' },
    {
      key: 'test_coverage',
      header: 'Test Coverage',
      render: (value) => value !== null ? `${value}%` : '-',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadComponents(filters)}>🔄</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search components..."
            value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id}
            onChange={e => setFilters({ ...filters, wave_id: e.target.value, page: 1 })}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as ComponentStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Complexity</label>
          <select className="select" value={filters.complexity || ''}
            onChange={e => setFilters({ ...filters, complexity: e.target.value as Complexity || undefined, page: 1 })}>
            <option value="">All</option>
            {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading components...</div>
        ) : error ? (
          <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>
        ) : (
          <>
            <DataTable data={components} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={filters.page === 1}
                  onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={filters.page === totalPages}
                  onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" maxLength={150} value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" maxLength={500} value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Angular Path</label>
                  <input type="text" className="form-input" maxLength={300} value={form.angular_path}
                    onChange={e => setForm({ ...form, angular_path: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" maxLength={300} value={form.react_path}
                    onChange={e => setForm({ ...form, react_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={form.wave_id}
                    onChange={e => setForm({ ...form, wave_id: e.target.value })}>
                    <option value="">No Wave</option>
                    {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Complexity</label>
                  <select className="form-select" value={form.complexity}
                    onChange={e => setForm({ ...form, complexity: e.target.value as Complexity })} required>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority Score</label>
                  <input type="number" className="form-input" min={1} max={100} value={form.priority_score}
                    onChange={e => setForm({ ...form, priority_score: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Dependencies</label>
                  <textarea className="form-textarea" maxLength={1000} value={form.dependencies}
                    onChange={e => setForm({ ...form, dependencies: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min={0} max={100} value={form.test_coverage}
                    onChange={e => setForm({ ...form, test_coverage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" maxLength={1000} value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingComponent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}