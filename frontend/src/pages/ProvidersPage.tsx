import { useState, useEffect } from 'react';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editProvider, setEditProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({ first_name: '', last_name: '', specialty: '', npi: '', email: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers(params);
      setProviders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_provider(form);
      setToast('Provider created');
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editProvider) return;
    try {
      const updateData: ProviderUpdate = { ...form };
      await update_provider(editProvider.id, updateData);
      setToast('Provider updated');
      setEditProvider(null);
      setShowModal(false);
      resetForm();
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Deactivate this provider?')) return;
    try {
      await delete_provider(id);
      setToast('Provider deactivated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const resetForm = () => setForm({ first_name: '', last_name: '', specialty: '', npi: '', email: '' });
  const openEdit = (p: ProviderResponse) => {
    setEditProvider(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, specialty: p.specialty, npi: p.npi, email: p.email, phone: p.phone, department: p.department });
    setShowModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-yellow' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'first_name', header: 'Name', render: (_, r) => `Dr. ${r.first_name} ${r.last_name}` },
    { key: 'specialty', header: 'Specialty' },
    { key: 'npi', header: 'NPI' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(r); }}>✏️</button>
        <button className="icon-btn delete" onClick={(e) => { e.stopPropagation(); handleDelete(r.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers ({total})</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditProvider(null); setShowModal(true); }}>+ Add Provider</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name, NPI..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Specialty</label>
          <input type="text" placeholder="e.g. Cardiology" onChange={e => setFilters(f => ({ ...f, specialty: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : <DataTable data={providers} columns={columns} />}
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editProvider ? 'Edit Provider' : 'Add Provider'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="required">First Name</label><input value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="required">Last Name</label><input value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Specialty</label><input value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} /></div>
                <div className="form-group"><label className="required">NPI</label><input value={form.npi} onChange={e => setForm({ ...form, npi: e.target.value })} maxLength={10} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="required">Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label>Phone</label><input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <div className="form-group"><label>Department</label><input value={form.department || ''} onChange={e => setForm({ ...form, department: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editProvider ? handleUpdate : handleCreate}>{editProvider ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}