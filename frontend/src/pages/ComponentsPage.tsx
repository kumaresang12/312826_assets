import { useState, useEffect } from 'react';
import { list_components, create_component, update_component, delete_component, list_waves } from '../api-client';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentStatus, ComponentListParams, WaveResponse, OriginalLanguage } from '../types';
import { COMPONENT_STATUS_OPTIONS, ORIGINAL_LANGUAGE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({ page: 1, page_size: 20, sort_by: 'name', order: 'asc' });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editComponent, setEditComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '', wave_id: '', description: '', original_language: 'cpp', status: 'pending', test_coverage: 0, defect_count: 0, lines_of_code: undefined
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_components(params);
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
      console.error(e);
    }
  };
  useEffect(() => { loadWaves(); }, []);
  useEffect(() => { loadComponents(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditComponent(null);
    setForm({ name: '', wave_id: waves[0]?.id || '', description: '', original_language: 'cpp', status: 'pending', test_coverage: 0, defect_count: 0, lines_of_code: undefined });
    setModalOpen(true);
  };
  const openEdit = (comp: ComponentResponse) => {
    setEditComponent(comp);
    setForm({
      name: comp.name, wave_id: comp.wave_id, description: comp.description || '',
      original_language: comp.original_language, status: comp.status,
      test_coverage: comp.test_coverage, defect_count: comp.defect_count, lines_of_code: comp.lines_of_code
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editComponent) {
        const updateData: ComponentUpdate = { name: form.name, wave_id: form.wave_id, description: form.description, status: form.status, test_coverage: form.test_coverage, defect_count: form.defect_count, lines_of_code: form.lines_of_code };
        await update_component(editComponent.id, updateData);
        setToast('Component updated successfully');
      } else {
        await create_component(form);
        setToast('Component created successfully');
      }
      setModalOpen(false);
      loadComponents(filters);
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
      setToast('Component deleted successfully');
      loadComponents(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSort = (key: keyof ComponentResponse) => {
    const sortableKeys = ['name', 'status', 'test_coverage', 'created_at'];
    if (!sortableKeys.includes(String(key))) return;
    setFilters(f => ({
      ...f,
      sort_by: String(key),
      order: f.sort_by === String(key) && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const getStatusPill = (status: ComponentStatus) => {
    const classes: Record<ComponentStatus, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red'
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getCoverageBar = (coverage: number) => {
    const colorClass = coverage >= 95 ? 'green' : coverage >= 80 ? 'yellow' : 'red';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className={`progress-fill ${colorClass}`} style={{ width: `${coverage}%` }}></div>
        </div>
        <span>{coverage.toFixed(1)}%</span>
      </div>
    );
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'wave_name', header: 'Wave' },
    { key: 'status', header: 'Status', sortable: true, render: (v) => getStatusPill(v as ComponentStatus) },
    { key: 'test_coverage', header: 'Test Coverage', sortable: true, render: (v) => getCoverageBar(v as number) },
    { key: 'defect_count', header: 'Defects' },
    { key: 'lines_of_code', header: 'LOC', render: (v) => v ? String(v) : '-' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  const isFormValid = form.name && form.wave_id;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search components..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Wave</label>
          <select className="select" value={filters.wave_id || ''} onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Waves</option>
            {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable
            data={components}
            columns={columns}
            onSort={handleSort}
            sortKey={filters.sort_by as keyof ComponentResponse}
            sortOrder={filters.order as 'asc' | 'desc'}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editComponent ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave <span className="required">*</span></label>
                <select className="form-select" value={form.wave_id} onChange={e => setForm(f => ({ ...f, wave_id: e.target.value }))}>
                  <option value="">Select a wave</option>
                  {waves.map(w => <option key={w.id} value={w.id}>Wave {w.wave_number}: {w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} maxLength={500} />
              </div>
              <div className="form-group">
                <label className="form-label">Original Language</label>
                <select className="form-select" value={form.original_language} onChange={e => setForm(f => ({ ...f, original_language: e.target.value as OriginalLanguage }))} disabled={!!editComponent}>
                  {ORIGINAL_LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input className="form-input" type="number" min={0} max={100} step={0.1} value={form.test_coverage ?? 0} onChange={e => setForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Defect Count</label>
                <input className="form-input" type="number" min={0} value={form.defect_count ?? 0} onChange={e => setForm(f => ({ ...f, defect_count: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lines of Code</label>
                <input className="form-input" type="number" min={0} value={form.lines_of_code ?? ''} onChange={e => setForm(f => ({ ...f, lines_of_code: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!isFormValid || submitting}>
                {submitting ? 'Saving...' : editComponent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}