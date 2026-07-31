import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, Wave, ApplicationStatus } from '../types';
import { WAVE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', wave: 'wave_1' });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_applications(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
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
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ name: '', wave: 'wave_1' });
      setToast('Application created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_application(editItem.id, editForm);
      setEditItem(null);
      setToast('Application updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      wave: item.wave,
      status: item.status,
      owner: item.owner,
      repository_url: item.repository_url,
      progress_percent: item.progress_percent,
    });
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'wave', header: 'Wave', render: v => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ').toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'owner', header: 'Owner', render: v => v || '-' },
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'defect_count', header: 'Defects' },
    { key: 'test_case_count', header: 'Tests' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search applications..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.wave || ''} onChange={e => setFilters(f => ({ ...f, wave: (e.target.value as Wave) || undefined, page: 1 }))}>
          <option value="">All Waves</option>
          {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ').toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ApplicationStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : items.length === 0 ? (
          <div className="empty-state">
            <p>No applications found.</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Application</button>
          </div>
        ) : (
          <>
            <DataTable data={items} columns={columns} onRowClick={row => navigate(`/applications/${row.id}`)} actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <select value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Application</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Wave</label>
              <select className="form-select" value={form.wave} onChange={e => setForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ').toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Owner</label>
              <input className="form-input" value={form.owner || ''} onChange={e => setForm(f => ({ ...f, owner: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Repository URL</label>
              <input className="form-input" value={form.repository_url || ''} onChange={e => setForm(f => ({ ...f, repository_url: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Name</label>
              <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Wave</label>
              <select className="form-select" value={editForm.wave || ''} onChange={e => setEditForm(f => ({ ...f, wave: e.target.value as Wave }))}>
                {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ').toUpperCase()}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Status</label>
              <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ApplicationStatus }))}>
                {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Owner</label>
              <input className="form-input" value={editForm.owner || ''} onChange={e => setEditForm(f => ({ ...f, owner: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Repository URL</label>
              <input className="form-input" value={editForm.repository_url || ''} onChange={e => setEditForm(f => ({ ...f, repository_url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label required">Progress (%)</label>
              <input className="form-input" type="number" min="0" max="100" value={editForm.progress_percent ?? 0} onChange={e => setEditForm(f => ({ ...f, progress_percent: Number(e.target.value) }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}