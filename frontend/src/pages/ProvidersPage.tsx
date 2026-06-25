import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProvidersPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editProvider, setEditProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreate>({ first_name: '', last_name: '', specialty: '', license_number: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [specialtyDebounce, setSpecialtyDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_providers(filters);
      setProviders(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleSpecialty = (value: string) => {
    if (specialtyDebounce) clearTimeout(specialtyDebounce);
    setSpecialtyDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, specialty: value || undefined, page: 1 }));
    }, 300));
  };
  const openCreate = () => {
    setEditProvider(null);
    setForm({ first_name: '', last_name: '', specialty: '', license_number: '', email: '', phone: '' });
    setModalOpen(true);
  };
  const openEdit = (provider: ProviderResponse) => {
    setEditProvider(provider);
    setForm({
      first_name: provider.first_name,
      last_name: provider.last_name,
      specialty: provider.specialty,
      license_number: provider.license_number,
      email: provider.email,
      phone: provider.phone,
      office_location: provider.office_location || undefined,
      consultation_fee: provider.consultation_fee || undefined,
      bio: provider.bio || undefined,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editProvider) {
        const updateData: ProviderUpdate = { ...form };
        await update_provider(editProvider.id, updateData);
        setToast('Provider updated successfully');
      } else {
        await create_provider(form);
        setToast('Provider created successfully');
      }
      setModalOpen(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (provider: ProviderResponse) => {
    if (!window.confirm(`Delete provider ${provider.first_name} ${provider.last_name}?`)) return;
    try {
      await delete_provider(provider.id);
      setToast('Provider deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<ProviderResponse>[] = [
    { key: 'provider_number', header: 'Provider #' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'specialty', header: 'Specialty' },
    { key: 'license_number', header: 'License #' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Provider</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search providers..." onChange={(e) => handleSearch(e.target.value)} />
        <input type="text" className="filter-input" placeholder="Filter by specialty..." onChange={(e) => handleSpecialty(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROVIDER_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="card" style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      <div className="table-container">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={providers} columns={columns} onView={(p) => navigate(`/providers/${p.id}`)} onEdit={openEdit} onDelete={handleDelete} />
        )}
        {!loading && providers.length > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {providers.length} of {total} providers</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProvider ? 'Edit Provider' : 'Add Provider'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialty <span className="required">*</span></label>
                  <input className="form-input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number <span className="required">*</span></label>
                  <input className="form-input" value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Office Location</label>
                  <input className="form-input" value={form.office_location || ''} onChange={(e) => setForm({ ...form, office_location: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee ($)</label>
                  <input type="number" step="0.01" className="form-input" value={form.consultation_fee || ''} onChange={(e) => setForm({ ...form, consultation_fee: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Bio</label>
                  <textarea className="form-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}