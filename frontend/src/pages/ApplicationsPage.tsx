import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application, get_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse, ApplicationStatus, Priority } from '../types';
import { APPLICATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: ApplicationStatus) {
  const colors: Record<ApplicationStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', rollback: 'pill-red' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getPriorityPill(priority: Priority) {
  const colors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${colors[priority]}`}>{priority}</span>;
}
export default function ApplicationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    priority: undefined,
    wave_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [detailItem, setDetailItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate & ApplicationUpdate>({ name: '', description: '', priority: 'medium' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadWaves = async () => {
      try {
        const res = await list_waves({ page_size: 100 });
        setWaves(res.items);
      } catch (e) { console.error(e); }
    };
    loadWaves();
  }, []);
  useEffect(() => {
    if (id) {
      const loadDetail = async () => {
        setLoading(true);
        try {
          const data = await get_application(id);
          setDetailItem(data);
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadDetail();
    } else {
      setDetailItem(null);
      loadData(filters);
    }
  }, [id]);
  useEffect(() => {
    if (!id) loadData(filters);
  }, [filters, id]);
  const loadData = async (params: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', description: '', priority: 'medium', repository_url: '', wave_id: '', target_date: '', owner_name: '', notes: '' });
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description,
      priority: item.priority,
      status: item.status,
      repository_url: item.repository_url || '',
      wave_id: item.wave_id || '',
      target_date: item.target_date || '',
      owner_name: item.owner_name || '',
      notes: item.notes || '',
      completion_percentage: item.completion_percentage,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_application(editItem.id, form);
        if (detailItem) {
          setDetailItem(updated);
        } else {
          setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        }
        setToast('Application updated');
      } else {
        const created = await create_application(form as ApplicationCreate);
        setItems((prev) => [created, ...prev]);
        setToast('Application created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: ApplicationResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_application(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as Priority) },
    { key: 'wave_name', header: 'Wave', render: (v) => v || '-' },
    { key: 'completion_percentage', header: 'Progress', render: (v) => (
      <div>
        <div className="progress-bar"><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <div className="progress-text">{v}%</div>
      </div>
    )},
    { key: 'open_issues_count', header: 'Issues', render: (v) => <span className={Number(v) > 0 ? 'pill pill-red' : ''}>{v}</span> },
    { key: 'target_date', header: 'Target Date', render: (v) => v || '-' },
    { key: 'owner_name', header: 'Owner', render: (v) => v || '-' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (detailItem) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">{detailItem.name}</h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={() => navigate('/applications')}>Back</button>
            <button className="btn btn-primary" onClick={() => openEdit(detailItem)}>Edit</button>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(detailItem.status)}</div></div>
              <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value">{getPriorityPill(detailItem.priority)}</div></div>
              <div className="detail-item"><div className="detail-label">Wave</div><div className="detail-value">{detailItem.wave_name || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Owner</div><div className="detail-value">{detailItem.owner_name || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Target Date</div><div className="detail-value">{detailItem.target_date || '-'}</div></div>
              <div className="detail-item"><div className="detail-label">Completion</div><div className="detail-value">{detailItem.completion_percentage}%</div></div>
              <div className="detail-item"><div className="detail-label">Open Issues</div><div className="detail-value">{detailItem.open_issues_count}</div></div>
              <div className="detail-item"><div className="detail-label">Repository</div><div className="detail-value">{detailItem.repository_url || '-'}</div></div>
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{detailItem.description}</div>
            </div>
            {detailItem.notes && (
              <div style={{ marginTop: 16 }}>
                <div className="detail-label">Notes</div>
                <div className="detail-value">{detailItem.notes}</div>
              </div>
            )}
          </div>
        </div>
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Application</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>{APPLICATION_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}><option value="">None</option>{waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Owner Name</label><input className="form-input" value={form.owner_name || ''} onChange={(e) => setForm({ ...form, owner_name: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value || null })} /></div>
                <div className="form-group"><label className="form-label">Completion %</label><input type="number" min="0" max="100" className="form-input" value={form.completion_percentage ?? 0} onChange={(e) => setForm({ ...form, completion_percentage: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} /></div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSubmit}>Save</button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as ApplicationStatus) || undefined, page: 1 })}>
          <option value="">All Status</option>
          {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: (e.target.value as Priority) || undefined, page: 1 })}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.wave_id || ''} onChange={(e) => setFilters({ ...filters, wave_id: e.target.value || undefined, page: 1 })}>
          <option value="">All Waves</option>
          {waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/applications/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      <div className="pagination">
        <div className="pagination-info">Showing {items.length} of {total} applications</div>
        <div className="pagination-controls">
          <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
          <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'Add Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}</select></div>
              {editItem && <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}>{APPLICATION_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}</select></div>}
              <div className="form-group"><label className="form-label">Wave</label><select className="form-select" value={form.wave_id || ''} onChange={(e) => setForm({ ...form, wave_id: e.target.value || null })}><option value="">None</option>{waves.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Target Date</label><input type="date" className="form-input" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Owner Name</label><input className="form-input" value={form.owner_name || ''} onChange={(e) => setForm({ ...form, owner_name: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Repository URL</label><input className="form-input" value={form.repository_url || ''} onChange={(e) => setForm({ ...form, repository_url: e.target.value || null })} /></div>
              {editItem && <div className="form-group"><label className="form-label">Completion %</label><input type="number" min="0" max="100" className="form-input" value={form.completion_percentage ?? 0} onChange={(e) => setForm({ ...form, completion_percentage: Number(e.target.value) })} /></div>}
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}