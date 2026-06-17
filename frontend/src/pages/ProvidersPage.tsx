import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams } from '../types';
export default function ProvidersPage() {
  const [searchParams] = useSearchParams();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProviderListParams>({
    search: '', specialty: '', status: searchParams.get('status') as ProviderListParams['status'] || undefined, page: 1, page_size: 20
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({
    first_name: '', last_name: '', specialty: '', email: '', phone: '', npi_number: null, license_number: null, department: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadProviders();
  }, [filters]);
  const loadProviders = async () => {
    setLoading(true);
    try {
      const data = await list_providers(filters);
      setProviders(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_provider(form);
      setShowModal(false);
      resetForm();
      loadProviders();
      showToast('Provider created successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingProvider) return;
    setSubmitting(true);
    try {
      const updateData: ProviderUpdate = { ...form };
      await update_provider(editingProvider.id, updateData);
      setShowModal(false);
      setEditingProvider(null);
      resetForm();
      loadProviders();
      showToast('Provider updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this provider?')) return;
    try {
      await delete_provider(id);
      loadProviders();
      showToast('Provider deactivated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEdit = (provider: ProviderResponse) => {
    setEditingProvider(provider);
    setForm({
      first_name: provider.first_name, last_name: provider.last_name, specialty: provider.specialty,
      email: provider.email, phone: provider.phone, npi_number: provider.npi_number,
      license_number: provider.license_number, department: provider.department
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({ first_name: '', last_name: '', specialty: '', email: '', phone: '', npi_number: null, license_number: null, department: null });
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-yellow' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'provider_id', header: 'Provider ID' },
    { key: 'first_name', header: 'Name', render: (_, row) => `Dr. ${row.last_name}, ${row.first_name}` },
    { key: 'specialty', header: 'Specialty' },
    { key: 'department', header: 'Department', render: v => v || '-' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>Delete</button>
      </div>
    )}
  ];
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={() => { setEditingProvider(null); resetForm(); setShowModal(true); }}>+ Add Provider</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name or specialty..." onChange={e => handleSearch(e.target.value)} />
          <input className="filter-input" placeholder="Specialty" value={filters.specialty || ''} onChange={e => setFilters(f => ({ ...f, specialty: e.target.value, page: 1 }))} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <DataTable data={providers} columns={columns} loading={loading} emptyMessage="No providers found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProvider ? 'Edit Provider' : 'Add Provider'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Specialty</label>
                <input className="form-input" value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">NPI Number</label>
                  <input className="form-input" value={form.npi_number || ''} onChange={e => setForm(f => ({ ...f, npi_number: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number</label>
                  <input className="form-input" value={form.license_number || ''} onChange={e => setForm(f => ({ ...f, license_number: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value || null }))} />
              </div>
              {editingProvider && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(editingProvider as ProviderResponse).status} onChange={e => setEditingProvider(p => p ? { ...p, status: e.target.value as ProviderResponse['status'] } : null)}>
                    {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingProvider ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : editingProvider ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}