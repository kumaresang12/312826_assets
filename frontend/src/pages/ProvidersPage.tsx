import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_providers, create_provider, update_provider } from '../api-client';
import type { ProviderResponse, ProviderCreateRequest, ProviderUpdateRequest, ProviderListParams, Specialty } from '../types';
import { SPECIALTY_OPTIONS } from '../types';
export default function ProvidersPage() {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProviderListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<ProviderResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [createForm, setCreateForm] = useState<ProviderCreateRequest>({ first_name: '', last_name: '', specialty: 'general_practice', phone: '', email: '', is_active: true });
  const [editForm, setEditForm] = useState<ProviderUpdateRequest>({ phone: '', email: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadProviders = useCallback(async (params: ProviderListParams) => {
    setLoading(true);
    try {
      const res = await list_providers(params);
      setProviders(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadProviders(filters);
  }, [filters, loadProviders]);
  const handleSpecialtyFilter = (value: string) => {
    setFilters(f => ({ ...f, specialty: value as Specialty || undefined, page: 1 }));
  };
  const handleActiveFilter = (value: string) => {
    let isActive: boolean | undefined;
    if (value === 'true') isActive = true;
    else if (value === 'false') isActive = false;
    setFilters(f => ({ ...f, is_active: isActive, page: 1 }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_provider(createForm);
      showToast('Provider created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', specialty: 'general_practice', phone: '', email: '', is_active: true });
      loadProviders(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedProvider) return;
    setSaving(true);
    try {
      await update_provider(selectedProvider.id, editForm);
      showToast('Provider updated successfully', 'success');
      setShowEditModal(false);
      setSelectedProvider(null);
      loadProviders(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openEdit = (provider: ProviderResponse) => {
    setSelectedProvider(provider);
    setEditForm({ phone: provider.phone, email: provider.email, is_active: provider.is_active });
    setShowEditModal(true);
  };
  const columns: Column<ProviderResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'specialty', header: 'Specialty', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email', render: v => v || '-' },
    { key: 'is_active', header: 'Status', render: v => <span className={`status-dot ${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Providers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Provider</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Specialty</label>
            <select className="select" value={filters.specialty || ''} onChange={e => handleSpecialtyFilter(e.target.value)}>
              <option value="">All</option>
              {SPECIALTY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => handleActiveFilter(e.target.value)}>
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
        <DataTable<ProviderResponse>
          data={providers}
          columns={columns}
          loading={loading}
          emptyMessage="No providers found"
          actions={p => (
            <>
              <button className="icon-btn" title="Edit" onClick={() => openEdit(p)}>✏️</button>
              <button className="icon-btn" title="Availability" onClick={() => navigate(`/providers/${p.id}/availability`)}>📅</button>
            </>
          )}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Provider</h3><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Specialty</label><select className="form-select" value={createForm.specialty} onChange={e => setCreateForm({ ...createForm, specialty: e.target.value as Specialty })}>{SPECIALTY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={createForm.email || ''} onChange={e => setCreateForm({ ...createForm, email: e.target.value || null })} /></div>
              </div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={createForm.is_active} onChange={e => setCreateForm({ ...createForm, is_active: e.target.checked })} /> Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Provider</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} /> Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}