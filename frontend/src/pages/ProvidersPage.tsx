import { useState, useEffect } from 'react';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProvidersPage() {
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 });
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProvider, setEditProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({ first_name: '', last_name: '', specialty: '', email: '' });
  const [saving, setSaving] = useState(false);
  const loadProviders = async (params: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers(params);
      setProviders(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadProviders(filters); }, [filters]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: search || undefined, specialty: specialty || undefined, page: 1 })), 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [search, specialty]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditProvider(null);
    setForm({ first_name: '', last_name: '', specialty: '', email: '' });
    setModalOpen(true);
  };
  const openEdit = (p: ProviderResponse) => {
    setEditProvider(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, specialty: p.specialty, email: p.email, phone: p.phone, license_number: p.license_number, npi_number: p.npi_number });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editProvider) {
        const updated = await update_provider(editProvider.id, form as ProviderUpdate);
        setProviders(prev => prev.map(p => p.id === editProvider.id ? updated : p));
        setToast({ msg: 'Provider updated', type: 'success' });
      } else {
        const created = await create_provider(form);
        setProviders(prev => [created, ...prev]);
        setTotal(t => t + 1);
        setToast({ msg: 'Provider created', type: 'success' });
      }
      setModalOpen(false);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (p: ProviderResponse) => {
    if (!window.confirm('Deactivate this provider?')) return;
    try {
      await delete_provider(p.id);
      setProviders(prev => prev.map(pr => pr.id === p.id ? { ...pr, status: 'inactive' } : pr));
      setToast({ msg: 'Provider deactivated', type: 'success' });
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'last_name', header: 'Name', render: (_, row) => `${row.last_name}, ${row.first_name}` },
    { key: 'specialty', header: 'Specialty' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => v as string || '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="icon-btn danger" title="Deactivate" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Provider</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search name..." value={search} onChange={e => setSearch(e.target.value)} />
        <input type="text" className="filter-input" placeholder="Filter by specialty..." value={specialty} onChange={e => setSpecialty(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      <DataTable data={providers} columns={columns} keyField="id" loading={loading} emptyMessage="No providers found." page={filters.page} pageSize={filters.page_size} total={total} onPageChange={p => setFilters(f => ({ ...f, page: p }))} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editProvider ? 'Edit Provider' : 'Add Provider'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Specialty</label><input className="form-input" value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">License Number</label><input className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">NPI Number</label><input className="form-input" value={form.npi_number || ''} onChange={e => setForm(f => ({ ...f, npi_number: e.target.value }))} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}