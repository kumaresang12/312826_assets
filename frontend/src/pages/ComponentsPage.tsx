import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, MigrationStatus, ComponentType } from '../types';
import { COMPONENT_TYPE_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const getMigrationStatusPill = (status: MigrationStatus) => {
  const map: Record<MigrationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green' };
  return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
};
const getTypePill = (type: ComponentType) => {
  const map: Record<ComponentType, string> = { smart: 'pill-purple', presentational: 'pill-teal' };
  return <span className={`pill ${map[type]}`}>{type}</span>;
};

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    component_type: undefined,
    migration_status: (searchParams.get('migration_status') as MigrationStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '', component_type: 'smart', migration_status: 'pending', test_coverage: 0,
    angular_path: '', react_path: '', description: null, complexity_score: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotal(res.total);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', component_type: 'smart', migration_status: 'pending', test_coverage: 0, angular_path: '', react_path: '', description: null, complexity_score: null });
    setModalOpen(true);
  };

  const openEditModal = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name, component_type: item.component_type, migration_status: item.migration_status,
      test_coverage: item.test_coverage, angular_path: item.angular_path, react_path: item.react_path,
      description: item.description, complexity_score: item.complexity_score,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form as ComponentUpdate);
        setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setComponents((prev) => [created, ...prev]);
        setTotal((t) => t + 1);
        setToast('Component created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents((prev) => prev.filter((c) => c.id !== id));
      setTotal((t) => t - 1);
      setToast('Component deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => getTypePill(v as ComponentType) },
    { key: 'migration_status', header: 'Status', render: (v) => getMigrationStatusPill(v as MigrationStatus) },
    { key: 'test_coverage', header: 'Coverage', render: (v) => (
      <div className="coverage-cell">
        <span className="coverage-value">{(v as number).toFixed(0)}%</span>
        <div className="progress-bar" style={{ width: 60 }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
      </div>
    )},
    { key: 'complexity_score', header: 'Complexity', render: (v) => v ?? '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id' as keyof Component, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-icon" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search components..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.component_type || ''} onChange={(e) => setFilters((f) => ({ ...f, component_type: (e.target.value || undefined) as ComponentType | undefined, page: 1 }))}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.migration_status || ''} onChange={(e) => setFilters((f) => ({ ...f, migration_status: (e.target.value || undefined) as MigrationStatus | undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>
        ) : (
          <>
            <DataTable data={components} columns={columns} keyField="id" onRowClick={(row) => navigate(`/components/${row.id}`)} />
            {total > 0 && (
              <div className="pagination">
                <div className="pagination-info">Showing {components.length} of {total}</div>
                <div className="pagination-controls">
                  <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                  <button className="btn btn-secondary" disabled={components.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={form.component_type} onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}>
                    {COMPONENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Migration Status</label>
                  <select className="form-select" value={form.migration_status || 'pending'} onChange={(e) => setForm({ ...form, migration_status: e.target.value as MigrationStatus })}>
                    {MIGRATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" min="0" max="100" value={form.test_coverage ?? 0} onChange={(e) => setForm({ ...form, test_coverage: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity (1-10)</label>
                  <input type="number" className="form-input" min="1" max="10" value={form.complexity_score ?? ''} onChange={(e) => setForm({ ...form, complexity_score: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path <span className="required">*</span></label>
                <input className="form-input" value={form.angular_path} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path <span className="required">*</span></label>
                <input className="form-input" value={form.react_path} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.angular_path || !form.react_path}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}