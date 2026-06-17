import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (s: string) => {
  const cls = s === 'active' ? 'pill-green' : s === 'inactive' ? 'pill-gray' : 'pill-yellow';
  return <span className={`pill ${cls}`}>{s}</span>;
};
export default function ProvidersPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProviderListParams>({ search: '', specialty: '', status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editProvider, setEditProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({ first_name: '', last_name: '', npi: '', specialty: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers(p);
      setProviders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditProvider(null);
    setForm({ first_name: '', last_name: '', npi: '', specialty: '' });
    setShowModal(true);
  };
  const openEdit = (p: ProviderResponse) => {
    setEditProvider(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, npi: p.npi, specialty: p.specialty, email: p.email, phone: p.phone, license_number: p.license_number, license_state: p.license_state });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editProvider) {
        const updated = await update_provider(editProvider.id, form as ProviderUpdate);
        setProviders(ps => ps.map(p => p.id === updated.id ? updated : p));
        setToast('Provider updated');
      } else {
        const created = await create_provider(form);
        setProviders(ps => [created, ...ps]);
        setToast('Provider created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Deactivate this provider?')) return;
    try {
      await delete_provider(id);
      setProviders(ps => ps.filter(p => p.id !== id));
      setToast('Provider deactivated');
    } catch (e) { setToast((e as Error).message); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<ProviderResponse>[] = [
    { key: 'npi', header: 'NPI' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'specialty', header: 'Specialty' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => statusPill(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Provider</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search by name or NPI..." onChange={e => handleSearchChange(e.target.value)} />
        <input className="filter-input" placeholder="Filter by specialty..." value={filters.specialty || ''} onChange={e => setFilters(f => ({ ...f, specialty: e.target.value, page: 1 }))} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : providers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-text">No providers found.</div>
            <button className="btn btn-primary" onClick={openCreate}>Add Provider</button>
          </div>
        ) : (
          <>
            <DataTable data={providers} columns={columns} onRowClick={p => navigate(`/providers/${p.id}`)} actions={p => (
              <>
                <button className="btn-icon" onClick={() => openEdit(p)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(p.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {providers.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editProvider ? 'Edit Provider' : 'Add Provider'}</div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">NPI</label><input className="form-input" value={form.npi} onChange={e => setForm(f => ({ ...f, npi: e.target.value }))} maxLength={10} /></div>
                <div className="form-group"><label className="form-label required">Specialty</label><input className="form-input" value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">License State</label><input className="form-input" value={form.license_state || ''} onChange={e => setForm(f => ({ ...f, license_state: e.target.value }))} maxLength={2} /></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}