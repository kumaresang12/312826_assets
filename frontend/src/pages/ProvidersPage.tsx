import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_providers, create_provider, update_provider, delete_provider } from '../api-client';
import type { ProviderResponse, ProviderCreateRequest, ProviderUpdateRequest, ProviderListParams } from '../types';
import { PROVIDER_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getStatusPill(status?: string) {
  const colors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', on_leave: 'pill-orange' };
  return <span className={`pill ${colors[status || ''] || 'pill-gray'}`}>{status?.replace('_', ' ') || 'N/A'}</span>;
}
export default function ProvidersPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [specialtyInput, setSpecialtyInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editProvider, setEditProvider] = useState<ProviderResponse | null>(null);
  const [form, setForm] = useState<ProviderCreateRequest>({ first_name: '', last_name: '', npi: '', specialty: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const loadData = async (params: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers(params);
      setProviders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleSpecialty = (val: string) => {
    setSpecialtyInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, specialty: val || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = () => {
    setEditProvider(null);
    setForm({ first_name: '', last_name: '', npi: '', specialty: '' });
    setShowModal(true);
  };
  const handleEdit = (p: ProviderResponse) => {
    setEditProvider(p);
    setForm({ first_name: p.first_name, last_name: p.last_name, npi: p.npi, specialty: p.specialty, email: p.email, phone: p.phone, department: p.department });
    setShowModal(true);
  };
  const handleDelete = async (p: ProviderResponse) => {
    if (!window.confirm('Deactivate this provider?')) return;
    try {
      await delete_provider(p.id);
      setToast({ msg: 'Provider deactivated', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editProvider) {
        const upd: ProviderUpdateRequest = { first_name: form.first_name, last_name: form.last_name, specialty: form.specialty, email: form.email, phone: form.phone, department: form.department };
        await update_provider(editProvider.id, upd);
        setToast({ msg: 'Provider updated', type: 'success' });
      } else {
        await create_provider(form);
        setToast({ msg: 'Provider created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'npi', header: 'NPI' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'specialty', header: 'Specialty' },
    { key: 'department', header: 'Department', render: v => v || '-' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Provider</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search name or NPI..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        <input className="filter-input" placeholder="Filter by specialty..." value={specialtyInput} onChange={e => handleSpecialty(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ProviderListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {PROVIDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : providers.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No providers found</p>
            <button className="btn btn-primary" onClick={handleCreate}>Add Provider</button>
          </div>
        ) : (
          <>
            <DataTable data={providers} columns={columns} onView={p => navigate(`/providers/${p.id}`)} onEdit={handleEdit} onDelete={handleDelete} />
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProvider ? 'Edit Provider' : 'Add Provider'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">NPI <span className="required">*</span></label>
                    <input className="form-input" required value={form.npi} onChange={e => setForm(f => ({ ...f, npi: e.target.value }))} disabled={!!editProvider} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Specialty <span className="required">*</span></label>
                    <input className="form-input" required value={form.specialty} onChange={e => setForm(f => ({ ...f, specialty: e.target.value }))} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value || undefined }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || undefined }))} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input className="form-input" value={form.department || ''} onChange={e => setForm(f => ({ ...f, department: e.target.value || undefined }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}