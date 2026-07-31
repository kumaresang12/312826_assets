import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_phases } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, PhaseResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [createForm, setCreateForm] = useState<ComponentCreate>({ name: '', component_type: 'ui_component', phase_id: '' });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setComponents(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadPhases = async () => {
      try {
        const data = await list_phases({});
        setPhases(data);
      } catch (e) { /* ignore */ }
    };
    loadPhases();
  }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters({ ...filters, search: val || undefined, page: 1 }); }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_component(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', component_type: 'ui_component', phase_id: '' });
      loadData(filters);
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_component(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Component updated successfully');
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
      loadData(filters);
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditItem(comp);
    setEditForm({ name: comp.name, component_type: comp.component_type, phase_id: comp.phase_id, angular_path: comp.angular_path || '', react_path: comp.react_path || '', status: comp.status, complexity: comp.complexity || undefined, test_coverage: comp.test_coverage ?? undefined, notes: comp.notes || '' });
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', tested: 'pill-purple', deployed: 'pill-green' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getComplexityPill = (complexity: string | null) => {
    if (!complexity) return '-';
    const map: Record<string, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${map[complexity] || 'pill-gray'}`}>{complexity}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'component_type', header: 'Type', render: (v) => <span>{String(v).replace('_', ' ')}</span> },
    { key: 'phase_name', header: 'Phase', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'complexity', header: 'Complexity', render: (v) => getComplexityPill(v as string | null) },
    { key: 'test_coverage', header: 'Test Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)} title="View"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search components..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="select" value={filters.phase_id || ''} onChange={(e) => setFilters({ ...filters, phase_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="select" value={filters.component_type || ''} onChange={(e) => setFilters({ ...filters, component_type: e.target.value || undefined, page: 1 })}>
            <option value="">All Types</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <DataTable data={components} columns={columns} loading={loading} emptyMessage="No components found." />
        {totalPages > 1 && (
          <div className="pagination" style={{ padding: '1rem' }}>
            <span className="pagination-info">Showing {components.length} of {total} components</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Component</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={createForm.component_type} onChange={(e) => setCreateForm({ ...createForm, component_type: e.target.value as ComponentCreate['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={createForm.phase_id} onChange={(e) => setCreateForm({ ...createForm, phase_id: e.target.value })}>
                    <option value="">Select phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={createForm.angular_path || ''} onChange={(e) => setCreateForm({ ...createForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={createForm.react_path || ''} onChange={(e) => setCreateForm({ ...createForm, react_path: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={createForm.complexity || ''} onChange={(e) => setCreateForm({ ...createForm, complexity: e.target.value as ComponentCreate['complexity'] || undefined })}>
                    <option value="">Select</option>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage %</label>
                  <input type="number" className="form-input" value={createForm.test_coverage ?? ''} onChange={(e) => setCreateForm({ ...createForm, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" value={editForm.component_type || ''} onChange={(e) => setEditForm({ ...editForm, component_type: e.target.value as ComponentUpdate['component_type'] })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={editForm.phase_id || ''} onChange={(e) => setEditForm({ ...editForm, phase_id: e.target.value })}>
                    <option value="">Select phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Angular Path</label>
                  <input type="text" className="form-input" value={editForm.angular_path || ''} onChange={(e) => setEditForm({ ...editForm, angular_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">React Path</label>
                  <input type="text" className="form-input" value={editForm.react_path || ''} onChange={(e) => setEditForm({ ...editForm, react_path: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status <span className="required">*</span></label>
                  <select className="form-select" value={editForm.status || 'pending'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentUpdate['status'] })}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={editForm.complexity || ''} onChange={(e) => setEditForm({ ...editForm, complexity: e.target.value as ComponentUpdate['complexity'] || undefined })}>
                    <option value="">Select</option>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage %</label>
                <input type="number" className="form-input" value={editForm.test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}