import { useState, useEffect } from 'react';
import { list_components, list_applications, create_component, update_component, delete_component } from '../api-client';
import { COMPLEXITY_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ApplicationResponse, Complexity, ComponentStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const [data, setData] = useState<ComponentResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', application_id: '', complexity: 'low' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components({ ...params, page });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApps();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    if (key === 'phase') {
      setFilters((f) => ({ ...f, [key]: value ? Number(value) : undefined }));
    } else {
      setFilters((f) => ({ ...f, [key]: value || undefined }));
    }
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', application_id: apps[0]?.id || '', complexity: 'low' });
    setShowModal(true);
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      application_id: item.application_id,
      angular_path: item.angular_path,
      react_path: item.react_path,
      complexity: item.complexity,
      phase: item.phase,
      estimated_hours: item.estimated_hours,
      assigned_to: item.assigned_to,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: ComponentStatus) => {
    const classes: Record<ComponentStatus, string> = {
      pending: 'pill-gray', in_progress: 'pill-blue', code_review: 'pill-purple', testing: 'pill-yellow', completed: 'pill-green',
    };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getComplexityPill = (c: Complexity) => {
    const classes: Record<Complexity, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
    return <span className={`pill ${classes[c]}`}>{c}</span>;
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'application_name', header: 'Application' },
    { key: 'complexity', header: 'Complexity', render: (_, row) => getComplexityPill(row.complexity) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'phase', header: 'Phase' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'assigned_to', header: 'Assigned To' },
    { key: 'estimated_hours', header: 'Est. Hours' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Component</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters">
        <input className="filter-input" placeholder="Search by name..." value={searchInput} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id || ''} onChange={(e) => handleFilterChange('application_id', e.target.value)}>
          <option value="">All Applications</option>
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.complexity || ''} onChange={(e) => handleFilterChange('complexity', e.target.value)}>
          <option value="">All Complexity</option>
          {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="filter-select" value={filters.phase ?? ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
          <option value="">All Phases</option>
          {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>Phase {p}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No components found."
          actions={(row) => (
            <>
              <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages} ({total} items)</span>
            <button className="btn btn-secondary pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                  <option value="">Select application</option>
                  {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as ComponentUpdate).status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus } as ComponentCreate)}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase ?? ''} onChange={(e) => setForm({ ...form, phase: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">Select phase</option>
                  {[0, 1, 2, 3, 4].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={form.angular_path || ''} onChange={(e) => setForm({ ...form, angular_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={form.react_path || ''} onChange={(e) => setForm({ ...form, react_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.application_id}>{submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}