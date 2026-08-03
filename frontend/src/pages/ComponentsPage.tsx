import { useState, useEffect } from 'react';
import { list_components, create_component, update_component, delete_component, list_phases } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, ComponentType, ComponentListParams, PhaseResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-green',
  testing: 'pill-yellow',
  deployed: 'pill-purple'
};
const typePillClass: Record<ComponentType, string> = {
  atom: 'pill-teal',
  molecule: 'pill-indigo',
  organism: 'pill-orange',
  page: 'pill-pink'
};
export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', component_type: 'atom', phase_id: '', status: 'pending', test_coverage: 0 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setComponents(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadPhases = async () => {
    try {
      const data = await list_phases();
      setPhases(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadPhases(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300));
  };
  const handleCreate = () => {
    setEditingItem(null);
    setForm({ name: '', component_type: 'atom', phase_id: phases[0]?.id || '', status: 'pending', test_coverage: 0 });
    setShowModal(true);
  };
  const handleEdit = (item: ComponentResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      component_type: item.component_type,
      phase_id: item.phase_id,
      angular_path: item.angular_path || '',
      react_path: item.react_path || '',
      status: item.status,
      test_coverage: item.test_coverage,
      notes: item.notes || ''
    });
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setComponents(components.filter(c => c.id !== id));
      showToast('Component deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        const updateData: ComponentUpdate = { name: form.name, component_type: form.component_type, phase_id: form.phase_id, angular_path: form.angular_path, react_path: form.react_path, status: form.status, test_coverage: form.test_coverage, notes: form.notes };
        const updated = await update_component(editingItem.id, updateData);
        setComponents(components.map(c => c.id === updated.id ? updated : c));
        showToast('Component updated', 'success');
      } else {
        const created = await create_component(form);
        loadData(filters);
        showToast('Component created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getCoverageClass = (coverage: number) => {
    if (coverage >= 85) return 'coverage-high';
    if (coverage >= 50) return 'coverage-mid';
    return 'coverage-low';
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => <span className={`pill ${typePillClass[v as ComponentType]}`}>{String(v)}</span> },
    { key: 'phase_name', header: 'Phase' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ComponentStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'test_coverage', header: 'Test Coverage', render: (v) => <span className={`coverage-text ${getCoverageClass(Number(v))}`}>{Number(v).toFixed(0)}%</span> },
    { key: 'angular_path', header: 'Angular Path', render: (v) => <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{String(v || '-')}</span> },
    { key: 'react_path', header: 'React Path', render: (v) => <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{String(v || '-')}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" onClick={() => handleEdit(row)} title="Edit">✏️</button>
        <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search components..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.phase_id || ''} onChange={e => setFilters({ ...filters, phase_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Phases</option>
          {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as ComponentStatus | undefined, page: 1 })}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.component_type || ''} onChange={e => setFilters({ ...filters, component_type: (e.target.value || undefined) as ComponentType | undefined, page: 1 })}>
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <DataTable data={components} columns={columns} loading={loading} emptyMessage="No components found." />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-select" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as ComponentType })} required>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select className="form-select" value={form.phase_id} onChange={e => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={form.angular_path || ''} onChange={e => setForm({ ...form, angular_path: e.target.value })} maxLength={255} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={form.react_path || ''} onChange={e => setForm({ ...form, react_path: e.target.value })} maxLength={255} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" value={form.test_coverage || 0} onChange={e => setForm({ ...form, test_coverage: Number(e.target.value) })} min={0} max={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={2000} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}