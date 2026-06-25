import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_beneficiaries, list_profiles, create_beneficiary, update_beneficiary, delete_beneficiary } from '../api-client';
import type { BeneficiaryResponse, BeneficiaryListParams, BeneficiaryCreateRequest, BeneficiaryUpdateRequest, ProfileResponse, Relationship } from '../types';
import { RELATIONSHIP_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export default function BeneficiariesPage() {
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryResponse[]>([]);
  const [profiles, setProfiles] = useState<ProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<BeneficiaryListParams>({ page: 1, page_size: 20 });
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBeneficiary, setEditingBeneficiary] = useState<BeneficiaryResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<BeneficiaryCreateRequest>({ profile_id: '', first_name: '', last_name: '', relationship: 'spouse', percentage: 0 });
  const [editFormData, setEditFormData] = useState<BeneficiaryUpdateRequest>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const loadBeneficiaries = async (params: BeneficiaryListParams) => {
    setLoading(true);
    try {
      const res = await list_beneficiaries(params);
      setBeneficiaries(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadProfiles = async () => {
    try {
      const res = await list_profiles({ page_size: 100 });
      setProfiles(res.items);
    } catch {
      /* ignore */
    }
  };
  useEffect(() => { loadProfiles(); }, []);
  useEffect(() => { loadBeneficiaries(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    setSearchTerm(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleRelationshipFilter = (rel: string) => {
    setFilters(f => ({ ...f, relationship: rel === 'all' ? undefined : rel as Relationship, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingBeneficiary(null);
    setFormData({ profile_id: profiles[0]?.id || '', first_name: '', last_name: '', relationship: 'spouse', percentage: 0, date_of_birth: null, email: null, phone: null });
    setFormErrors({});
    setModalOpen(true);
  };
  const openEditModal = (b: BeneficiaryResponse) => {
    setEditingBeneficiary(b);
    setEditFormData({ first_name: b.first_name, last_name: b.last_name, relationship: b.relationship, percentage: b.percentage, date_of_birth: b.date_of_birth, email: b.email, phone: b.phone });
    setFormErrors({});
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingBeneficiary(null);
  };
  const handleCreate = async () => {
    const errors: Record<string, string> = {};
    if (!formData.profile_id) errors.profile_id = 'Required';
    if (!formData.first_name) errors.first_name = 'Required';
    if (!formData.last_name) errors.last_name = 'Required';
    if (!formData.percentage || formData.percentage <= 0) errors.percentage = 'Must be greater than 0';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await create_beneficiary(formData);
      setToast('Beneficiary created successfully');
      closeModal();
      loadBeneficiaries(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingBeneficiary) return;
    setSubmitting(true);
    try {
      await update_beneficiary(editingBeneficiary.id, editFormData);
      setToast('Beneficiary updated successfully');
      closeModal();
      loadBeneficiaries(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (b: BeneficiaryResponse) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_beneficiary(b.id);
      setToast('Beneficiary deleted successfully');
      loadBeneficiaries(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<BeneficiaryResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'relationship', header: 'Relationship', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'percentage', header: 'Percentage', render: (v) => `${Number(v).toFixed(2)}%` },
    { key: 'email', header: 'Email', render: (v) => v || '-' },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Beneficiaries</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Beneficiary</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name..." value={searchTerm} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.relationship || 'all'} onChange={(e) => handleRelationshipFilter(e.target.value)}>
          <option value="all">All Relationships</option>
          {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={beneficiaries}
          columns={columns}
          loading={loading}
          emptyMessage="No beneficiaries found"
          actions={(row) => (
            <>
              <button className="action-btn" title="Edit" onClick={() => openEditModal(row)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
              </button>
              <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
              </button>
            </>
          )}
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {beneficiaries.length} of {total} beneficiaries</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingBeneficiary ? 'Edit Beneficiary' : 'Add Beneficiary'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingBeneficiary ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Profile <span className="required">*</span></label>
                    <select className={`form-select ${formErrors.profile_id ? 'error' : ''}`} value={formData.profile_id} onChange={(e) => setFormData({ ...formData, profile_id: e.target.value })}>
                      <option value="">Select a profile</option>
                      {profiles.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.email})</option>)}
                    </select>
                    {formErrors.profile_id && <div className="form-error">{formErrors.profile_id}</div>}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.first_name ? 'error' : ''}`} value={formData.first_name} onChange={(e) => setFormData({ ...formData, first_name: e.target.value })} />
                      {formErrors.first_name && <div className="form-error">{formErrors.first_name}</div>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.last_name ? 'error' : ''}`} value={formData.last_name} onChange={(e) => setFormData({ ...formData, last_name: e.target.value })} />
                      {formErrors.last_name && <div className="form-error">{formErrors.last_name}</div>}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Relationship <span className="required">*</span></label>
                      <select className="form-select" value={formData.relationship} onChange={(e) => setFormData({ ...formData, relationship: e.target.value as Relationship })}>
                        {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Percentage <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.percentage ? 'error' : ''}`} type="number" step="0.01" min="0.01" max="100" value={formData.percentage} onChange={(e) => setFormData({ ...formData, percentage: parseFloat(e.target.value) || 0 })} />
                      {formErrors.percentage && <div className="form-error">{formErrors.percentage}</div>}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input className="form-input" type="date" value={formData.date_of_birth || ''} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={formData.email || ''} onChange={(e) => setFormData({ ...formData, email: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={formData.phone || ''} onChange={(e) => setFormData({ ...formData, phone: e.target.value || null })} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input className="form-input" value={editFormData.first_name || ''} onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input className="form-input" value={editFormData.last_name || ''} onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Relationship</label>
                      <select className="form-select" value={editFormData.relationship || 'spouse'} onChange={(e) => setEditFormData({ ...editFormData, relationship: e.target.value as Relationship })}>
                        {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Percentage</label>
                      <input className="form-input" type="number" step="0.01" min="0.01" max="100" value={editFormData.percentage || 0} onChange={(e) => setEditFormData({ ...editFormData, percentage: parseFloat(e.target.value) || 0 })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input className="form-input" type="date" value={editFormData.date_of_birth || ''} onChange={(e) => setEditFormData({ ...editFormData, date_of_birth: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value || null })} />
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingBeneficiary ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : (editingBeneficiary ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}