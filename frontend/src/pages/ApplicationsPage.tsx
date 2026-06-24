import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, get_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, PhpFramework, PythonFramework } from '../types';
import { APPLICATION_STATUS_OPTIONS, PHP_FRAMEWORK_OPTIONS, PYTHON_FRAMEWORK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  const [sortKey, setSortKey] = useState<keyof ApplicationResponse>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({ name: '', php_framework: 'laravel', python_framework: 'fastapi', lines_of_code: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [detailItem, setDetailItem] = useState<ApplicationResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = useCallback(async (params: ApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_applications({ ...params, sort_by: sortKey as ApplicationListParams['sort_by'], order: sortOrder });
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [sortKey, sortOrder]);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => {
    if (id) {
      setDetailLoading(true);
      get_application(id).then(setDetailItem).catch(e => setError((e as Error).message)).finally(() => setDetailLoading(false));
    } else {
      setDetailItem(null);
    }
  }, [id]);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }
  }, [toast]);
  const handleSearch = (v: string) => {
    setSearchInput(v);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: v || undefined, page: 1 })), 300));
  };
  const handleSort = (key: keyof ApplicationResponse) => {
    if (sortKey === key) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortOrder('asc'); }
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', php_framework: 'laravel', python_framework: 'fastapi', lines_of_code: 1 }); setShowModal(true); };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', php_framework: item.php_framework, python_framework: item.python_framework, lines_of_code: item.lines_of_code, database_tables: item.database_tables, external_apis: item.external_apis, status: item.status, progress_percent: item.progress_percent });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form as ApplicationUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        if (detailItem?.id === updated.id) setDetailItem(updated);
        setToast('Application updated');
      } else {
        const created = await create_application(form);
        setItems([created, ...items]);
        setToast('Application created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_application(item.id);
      setItems(items.filter(i => i.id !== item.id));
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: ApplicationResponse, newStatus: ApplicationStatus) => {
    try {
      const updated = await update_application(item.id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      if (detailItem?.id === updated.id) setDetailItem(updated);
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusColors: Record<string, string> = { pending: 'gray', in_progress: 'blue', testing: 'yellow', deployed: 'green', decommissioned: 'dark-gray' };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'php_framework', header: 'PHP Framework' },
    { key: 'python_framework', header: 'Python Framework' },
    { key: 'lines_of_code', header: 'Lines of Code', render: v => Number(v).toLocaleString() },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill pill-${statusColors[row.status]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{row.status.replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="dropdown" onClick={e => e.stopPropagation()}>
            {APPLICATION_STATUS_OPTIONS.map(s => <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    )},
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div className="progress-wrapper">
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span className="progress-text">{v}%</span>
      </div>
    )},
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  if (id && detailItem) {
    return (
      <div>
        <button className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</button>
        <div className="page-header">
          <h1 className="page-title">{detailItem.name}</h1>
          <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
        </div>
        {detailLoading ? <div className="loading">Loading...</div> : (
          <div className="card">
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">PHP Framework</div><div className="detail-value">{detailItem.php_framework}</div></div>
                <div className="detail-item"><div className="detail-label">Python Framework</div><div className="detail-value">{detailItem.python_framework}</div></div>
                <div className="detail-item"><div className="detail-label">Lines of Code</div><div className="detail-value">{detailItem.lines_of_code.toLocaleString()}</div></div>
                <div className="detail-item"><div className="detail-label">Database Tables</div><div className="detail-value">{detailItem.database_tables}</div></div>
                <div className="detail-item"><div className="detail-label">External APIs</div><div className="detail-value">{detailItem.external_apis}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${statusColors[detailItem.status]}`}>{detailItem.status.replace('_', ' ')}</span></div></div>
                <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div className="progress-wrapper"><div className="progress-bar"><div className="progress-fill" style={{ width: `${detailItem.progress_percent}%` }} /></div><span className="progress-text">{detailItem.progress_percent}%</span></div></div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(detailItem.created_at).toLocaleString()}</div></div>
              </div>
              {detailItem.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{detailItem.description}</div></div>}
            </div>
          </div>
        )}
        {showModal && <Modal />}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  function Modal() {
    return (
      <div className="modal-overlay" onClick={() => setShowModal(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <span className="modal-title">{editItem ? 'Edit Application' : 'Add Application'}</span>
            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
          </div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
            <div className="form-group"><label className="form-label required">PHP Framework</label><select className="form-select" value={form.php_framework} onChange={e => setForm({ ...form, php_framework: e.target.value as PhpFramework })}>{PHP_FRAMEWORK_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Python Framework</label><select className="form-select" value={form.python_framework} onChange={e => setForm({ ...form, python_framework: e.target.value as PythonFramework })}>{PYTHON_FRAMEWORK_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Lines of Code</label><input className="form-input" type="number" min={1} value={form.lines_of_code} onChange={e => setForm({ ...form, lines_of_code: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label">Database Tables</label><input className="form-input" type="number" min={0} value={form.database_tables || 0} onChange={e => setForm({ ...form, database_tables: Number(e.target.value) })} /></div>
            <div className="form-group"><label className="form-label">External APIs</label><input className="form-input" type="number" min={0} value={form.external_apis || 0} onChange={e => setForm({ ...form, external_apis: Number(e.target.value) })} /></div>
            {editItem && <>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as ApplicationStatus })}>{APPLICATION_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Progress %</label><input className="form-input" type="number" min={0} max={100} value={form.progress_percent || 0} onChange={e => setForm({ ...form, progress_percent: Number(e.target.value) })} /></div>
            </>}
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name}>{submitting ? 'Saving...' : 'Save'}</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Search</label><input className="filter-input" placeholder="Search by name..." value={searchInput} onChange={e => handleSearch(e.target.value)} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined, page: 1 })}><option value="">All</option>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : items.length === 0 ? (
            <div className="empty-state"><p>No applications found.</p><button className="btn btn-primary" onClick={openCreate}>Add Application</button></div>
          ) : (
            <DataTable<ApplicationResponse> data={items} columns={columns} onSort={handleSort} sortKey={sortKey} sortOrder={sortOrder} onRowClick={row => navigate(`/applications/${row.id}`)} />
          )}
        </div>
      </div>
      {total > (filters.page_size || 20) && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem' }}>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <span style={{ padding: '0.5rem' }}>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
          <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      )}
      {showModal && <Modal />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}