import { useState, useEffect } from 'react';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams, ProviderStatus } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProviderListParams>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({ first_name: '', last_name: '', specialization: '', email: '', status: 'ACTIVE', consultation_duration_minutes: 30, working_hours_start: '09:00', working_hours_end: '17:00' });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const loadData = async (params: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers({ ...params, page, page_size: 20 });
      setProviders(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ first_name: '', last_name: '', specialization: '', email: '', status: 'ACTIVE', consultation_duration_minutes: 30, working_hours_start: '09:00', working_hours_end: '17:00' }); setModalOpen(true); };
  const openEdit = (item: ProviderResponse) => { setEditItem(item); setForm({ first_name: item.first_name, last_name: item.last_name, specialization: item.specialization, email: item.email, phone: item.phone || '', license_number: item.license_number || '', status: item.status, consultation_duration_minutes: item.consultation_duration_minutes, working_hours_start: item.working_hours_start, working_hours_end: item.working_hours_end }); setModalOpen(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: ProviderUpdate = { ...form };
        const res = await update_provider(editItem.id, upd);
        setProviders(prev => prev.map(p => p.id === res.id ? res : p));
        showToast('Provider updated', 'success');
      } else {
        const res = await create_provider(form);
        setProviders(prev => [...prev, res]);
        showToast('Provider created', 'success');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this provider?')) return;
    try { await delete_provider(id); setProviders(prev => prev.filter(p => p.id !== id)); showToast('Provider deleted', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const getStatusBadge = (status: ProviderStatus) => {
    const map: Record<ProviderStatus, string> = { ACTIVE: 'badge-green', INACTIVE: 'badge-gray', ON_LEAVE: 'badge-yellow' };
    return <span className={`badge ${map[status]}`}>{status}</span>;
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => v || '-' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusBadge(row.status) },
    { key: 'consultation_duration_minutes', header: 'Duration', render: v => `${v} min` },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Provider</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="input" placeholder="Name or specialization..." value={filters.search || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, search: e.target.value })); }} />
        </div>
        <div className="filter-group">
          <label>Specialization</label>
          <input type="text" className="input" placeholder="Filter by specialization" value={filters.specialization || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, specialization: e.target.value })); }} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, status: e.target.value as ProviderStatus || undefined })); }}>
            <option value="">All</option>
            {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={providers} columns={columns} loading={loading} emptyMessage="No providers found" actions={row => (
        <>
          <button className="action-btn edit" title="Edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Provider' : 'New Provider'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">First Name</label><input type="text" className="input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="required">Last Name</label><input type="text" className="input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="required">Specialization</label><input type="text" className="input" value={form.specialization} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} /></div>
              <div className="form-group"><label className="required">Email</label><input type="email" className="input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>Phone</label><input type="text" className="input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label>License Number</label><input type="text" className="input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status</label>
                  <select className="select" value={form.status || 'ACTIVE'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ProviderStatus }))}>
                    {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Duration (min)</label><input type="number" className="input" min={5} max={120} value={form.consultation_duration_minutes || 30} onChange={e => setForm(f => ({ ...f, consultation_duration_minutes: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Working Hours Start</label><input type="time" className="input" value={form.working_hours_start || '09:00'} onChange={e => setForm(f => ({ ...f, working_hours_start: e.target.value }))} /></div>
                <div className="form-group"><label>Working Hours End</label><input type="time" className="input" value={form.working_hours_end || '17:00'} onChange={e => setForm(f => ({ ...f, working_hours_end: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.first_name || !form.last_name || !form.specialization || !form.email} onClick={handleSubmit}>{saving ? 'Saving...' : (editItem ? 'Update' : 'Create')}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}