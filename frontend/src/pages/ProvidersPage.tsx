import { useState, useEffect } from 'react';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreateRequest, ProviderUpdateRequest, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatPhone(p: string) { const m = p.replace(/\D/g, '').match(/^(\d{3})(\d{3})(\d{4})$/); return m ? `(${m[1]}) ${m[2]}-${m[3]}` : p; }
function statusPill(s: string) {
  const cls = s === 'active' ? 'pill-green' : s === 'inactive' ? 'pill-gray' : 'pill-yellow';
  return <span className={`pill ${cls}`}>{s.replace('_', ' ')}</span>;
}
export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProviderListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderResponse | null>(null);
  const [createForm, setCreateForm] = useState<ProviderCreateRequest>({ first_name: '', last_name: '', specialty: '', email: '', phone: '' });
  const [editForm, setEditForm] = useState<ProviderUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p = page, f = filters) => {
    setLoading(true);
    try {
      const res = await list_providers({ ...f, page: p, page_size: 20 });
      setProviders(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) { showToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      const newFilters = { ...filters, search: value || undefined };
      setFilters(newFilters);
      loadData(1, newFilters);
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ProviderListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    loadData(1, newFilters);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_provider(createForm);
      setCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', specialty: '', email: '', phone: '' });
      loadData(1);
      showToast('Provider created');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleEdit = (p: ProviderResponse) => {
    setSelectedProvider(p);
    setEditForm({ ...p });
    setEditModal(true);
  };
  const handleUpdate = async () => {
    if (!selectedProvider) return;
    setSaving(true);
    try {
      await update_provider(selectedProvider.id, editForm);
      setEditModal(false);
      loadData();
      showToast('Provider updated');
    } catch (e) { showToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (p: ProviderResponse) => {
    if (!window.confirm(`Deactivate provider ${p.first_name} ${p.last_name}?`)) return;
    try {
      await delete_provider(p.id);
      loadData();
      showToast('Provider deactivated');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'specialty', header: 'Specialty' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => formatPhone(String(v)) },
    { key: 'license_number', header: 'License #', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); handleEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Delete" onClick={e => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Add Provider</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input className="input" placeholder="Name or specialty" onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Specialty</span>
          <input className="input" placeholder="Filter by specialty" onChange={e => handleFilterChange('specialty', e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="select" onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={providers} columns={columns} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {providers.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1)}>Prev</button>
              <span style={{ padding: '0 0.5rem' }}>{page} / {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Provider</h2><button className="icon-btn" onClick={() => setCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input className="input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input className="input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Specialty <span className="required">*</span></label><input className="input" value={createForm.specialty} onChange={e => setCreateForm({ ...createForm, specialty: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input type="email" className="input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone <span className="required">*</span></label><input className="input" value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">License Number</label><input className="input" value={createForm.license_number || ''} onChange={e => setCreateForm({ ...createForm, license_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">NPI Number</label><input className="input" value={createForm.npi_number || ''} onChange={e => setCreateForm({ ...createForm, npi_number: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Provider</h2><button className="icon-btn" onClick={() => setEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">First Name</label><input className="input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Specialty</label><input className="input" value={editForm.specialty || ''} onChange={e => setEditForm({ ...editForm, specialty: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">License Number</label><input className="input" value={editForm.license_number || ''} onChange={e => setEditForm({ ...editForm, license_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">NPI Number</label><input className="input" value={editForm.npi_number || ''} onChange={e => setEditForm({ ...editForm, npi_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>{PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}