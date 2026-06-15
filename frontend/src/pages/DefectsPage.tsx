import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { get_defects, get_defect, create_defect, update_defect, delete_defect } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS, DEFECT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Defect[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Defect | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', severity: 'p1', defect_type: 'locator_issue', reported_by: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    severity: (searchParams.get('severity') as DefectListParams['severity']) || undefined,
    status: (searchParams.get('status') as DefectListParams['status']) || undefined,
  });
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await get_defects({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (itemId: string) => {
    setDetailLoading(true);
    try {
      const data = await get_defect(itemId);
      setDetail(data);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (id) { loadDetail(id); } else { setDetail(null); } }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_defect(form);
      showToast('success', 'Defect reported');
      setModalOpen(false);
      setForm({ title: '', description: '', severity: 'p1', defect_type: 'locator_issue', reported_by: '' });
      loadData(1);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: DefectUpdate = {
        title: form.title,
        description: form.description,
        severity: form.severity,
        status: form.status,
        defect_type: form.defect_type,
        assigned_to: form.assigned_to,
      };
      await update_defect(editItem.id, updateData);
      showToast('success', 'Defect updated');
      setModalOpen(false);
      setEditItem(null);
      loadData();
      if (id === editItem.id) loadDetail(id);
    } catch (e) {
      showToast('error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: Defect) => {
    if (!window.confirm(`Delete defect "${item.title}"?`)) return;
    try {
      await delete_defect(item.id);
      showToast('success', 'Defect deleted');
      loadData();
      if (id === item.id) navigate('/defects');
    } catch (e) {
      showToast('error', (e as Error).message);
    }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', severity: 'p1', defect_type: 'locator_issue', reported_by: '', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (item: Defect) => {
    setEditItem(item);
    setForm({
      title: item.title,
      description: item.description,
      severity: item.severity,
      status: item.status,
      defect_type: item.defect_type,
      assigned_to: item.assigned_to,
      reported_by: item.reported_by,
    });
    setModalOpen(true);
  };
  const columns: Column<Defect>[] = [
    { key: 'defect_id', header: 'ID' },
    { key: 'title', header: 'Title', render: (_, row) => <span style={{ fontWeight: 500 }}>{row.title}</span> },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`pill pill-${v}`}>{String(v).toUpperCase()}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'defect_type', header: 'Type', render: (v) => <span className={`pill`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned', render: (v) => v || '-' },
    { key: 'sla_due_at', header: 'SLA Due', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'is_sla_breached', header: 'SLA', render: (v, row) => row.is_sla_breached ? <span className="sla-badge">⚠ Breached</span> : <span style={{ color: 'var(--success)' }}>OK</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => navigate(`/defects/${row.id}`)} title="View">👁</button>
          <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row)} title="Delete">🗑</button>
        </div>
      )
    },
  ];
  if (id && detail) {
    return (
      <div className="detail-page">
        {detailLoading ? <div className="loading-skeleton" style={{ height: '400px' }} /> : (
          <>
            <div className="detail-header">
              <div>
                <div className="detail-title">{detail.title}</div>
                <div className="detail-meta">
                  <span className={`pill pill-${detail.severity}`}>{detail.severity.toUpperCase()}</span>
                  <span className={`pill pill-${detail.status}`}>{detail.status.replace('_', ' ')}</span>
                  {detail.is_sla_breached && <span className="sla-badge">⚠ SLA Breached</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-secondary" onClick={() => navigate('/defects')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEdit(detail)}>Edit</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-section">
                  <div className="detail-section-title">Details</div>
                  <div className="detail-grid">
                    <div className="detail-item"><label>Defect ID</label><div className="detail-item-value">{detail.defect_id}</div></div>
                    <div className="detail-item"><label>Type</label><div className="detail-item-value">{detail.defect_type.replace('_', ' ')}</div></div>
                    <div className="detail-item"><label>Reported By</label><div className="detail-item-value">{detail.reported_by}</div></div>
                    <div className="detail-item"><label>Assigned To</label><div className="detail-item-value">{detail.assigned_to || '-'}</div></div>
                    <div className="detail-item"><label>SLA Due</label><div className="detail-item-value">{new Date(detail.sla_due_at).toLocaleString()}</div></div>
                    <div className="detail-item"><label>Created</label><div className="detail-item-value">{new Date(detail.created_at).toLocaleString()}</div></div>
                  </div>
                </div>
                <div className="detail-section">
                  <div className="detail-section-title">Description</div>
                  <div className="detail-content">{detail.description}</div>
                </div>
                {detail.resolution_notes && (
                  <div className="detail-section">
                    <div className="detail-section-title">Resolution Notes</div>
                    <div className="detail-content">{detail.resolution_notes}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Defect</h3>
                <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Title <span className="required">*</span></label>
                  <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Severity <span className="required">*</span></label>
                    <select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                      {SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select className="form-select" value={form.status || 'open'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                      {DEFECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Type <span className="required">*</span></label>
                  <select className="form-select" value={form.defect_type} onChange={e => setForm({ ...form, defect_type: e.target.value as typeof form.defect_type })}>
                    {DEFECT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Description <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>
                  {saving ? 'Saving...' : 'Update'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Defects</h1>
          <p className="page-subtitle">{total} defects found</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Report Defect</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="form-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select className="form-select" value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as typeof filters.severity || undefined })}>
            <option value="">All</option>
            {SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as typeof filters.status || undefined })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="form-select" value={filters.defect_type || ''} onChange={e => setFilters({ ...filters, defect_type: e.target.value as typeof filters.defect_type || undefined })}>
            <option value="">All</option>
            {DEFECT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({})}>Clear</button>
        </div>
      </div>
      <DataTable data={items} columns={columns} loading={loading} />
      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>Prev</button>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Severity <span className="required">*</span></label>
                  <select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as typeof form.severity })}>
                    {SEVERITY_OPTIONS.map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-select" value={form.status || 'open'} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {DEFECT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Type <span className="required">*</span></label>
                <select className="form-select" value={form.defect_type} onChange={e => setForm({ ...form, defect_type: e.target.value as typeof form.defect_type })}>
                  {DEFECT_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Reported By <span className="required">*</span></label>
                  <input className="form-input" value={form.reported_by} onChange={e => setForm({ ...form, reported_by: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving || !form.title || !form.description || !form.reported_by}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}