import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_profiles, create_profile, update_profile, delete_profile, validate_profile_email, validate_profile_phone } from '../api-client';
import type { ProfileResponse, ProfileListParams, ProfileCreateRequest, ProfileUpdateRequest, ProfileStatus } from '../types';
import { PROFILE_STATUS_OPTIONS, COUNTRY_OPTIONS } from '../types';
const formatDate = (d: string) => {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
const formatDateTime = (d: string) => {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
export default function ProfilesPage() {
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<ProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProfileListParams>({ page: 1, page_size: 20 });
  const [searchTerm, setSearchTerm] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ProfileResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProfileCreateRequest>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '',
    address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: 'US'
  });
  const [editFormData, setEditFormData] = useState<ProfileUpdateRequest>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [emailValidation, setEmailValidation] = useState<{ valid: boolean | null; loading: boolean }>({ valid: null, loading: false });
  const [phoneValidation, setPhoneValidation] = useState<{ valid: boolean | null; loading: boolean }>({ valid: null, loading: false });
  const [submitting, setSubmitting] = useState(false);
  const loadProfiles = async (params: ProfileListParams) => {
    setLoading(true);
    try {
      const res = await list_profiles(params);
      setProfiles(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadProfiles(filters); }, [filters]);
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
  const handleStatusFilter = (status: string) => {
    setFilters(f => ({ ...f, status: status === 'all' ? undefined : status as ProfileStatus, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters(f => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingProfile(null);
    setFormData({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: 'US' });
    setFormErrors({});
    setEmailValidation({ valid: null, loading: false });
    setPhoneValidation({ valid: null, loading: false });
    setModalOpen(true);
  };
  const openEditModal = (profile: ProfileResponse) => {
    setEditingProfile(profile);
    setEditFormData({
      first_name: profile.first_name, last_name: profile.last_name, email: profile.email,
      phone: profile.phone || '', date_of_birth: profile.date_of_birth,
      address_line1: profile.address_line1 || '', address_line2: profile.address_line2 || '',
      city: profile.city || '', state: profile.state || '', postal_code: profile.postal_code || '',
      country: profile.country, status: profile.status
    });
    setFormErrors({});
    setEmailValidation({ valid: null, loading: false });
    setPhoneValidation({ valid: null, loading: false });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingProfile(null);
  };
  const validateEmail = async (email: string, profileId?: string) => {
    if (!email) return;
    setEmailValidation({ valid: null, loading: true });
    try {
      const res = await validate_profile_email(profileId || '00000000-0000-0000-0000-000000000000', email);
      setEmailValidation({ valid: res.is_valid, loading: false });
      if (!res.is_valid) setFormErrors(e => ({ ...e, email: res.message || 'Invalid email' }));
      else setFormErrors(e => { const { email: _, ...rest } = e; return rest; });
    } catch {
      setEmailValidation({ valid: null, loading: false });
    }
  };
  const validatePhone = async (phone: string, profileId?: string) => {
    if (!phone) return;
    setPhoneValidation({ valid: null, loading: true });
    try {
      const res = await validate_profile_phone(profileId || '00000000-0000-0000-0000-000000000000', phone);
      setPhoneValidation({ valid: res.is_valid, loading: false });
      if (!res.is_valid) setFormErrors(e => ({ ...e, phone: res.message || 'Invalid phone' }));
      else setFormErrors(e => { const { phone: _, ...rest } = e; return rest; });
    } catch {
      setPhoneValidation({ valid: null, loading: false });
    }
  };
  const handleCreate = async () => {
    const errors: Record<string, string> = {};
    if (!formData.first_name) errors.first_name = 'Required';
    if (!formData.last_name) errors.last_name = 'Required';
    if (!formData.email) errors.email = 'Required';
    if (!formData.date_of_birth) errors.date_of_birth = 'Required';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await create_profile(formData);
      setToast('Profile created successfully');
      closeModal();
      loadProfiles(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editingProfile) return;
    setSubmitting(true);
    try {
      await update_profile(editingProfile.id, editFormData);
      setToast('Profile updated successfully');
      closeModal();
      loadProfiles(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (profile: ProfileResponse) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_profile(profile.id);
      setToast('Profile deleted successfully');
      loadProfiles(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ProfileResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'beneficiary_count', header: 'Beneficiaries', render: (v) => String(v ?? 0) },
    { key: 'updated_at', header: 'Updated', render: (v) => formatDateTime(String(v)) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">User Profiles</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Profile</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." value={searchTerm} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || 'all'} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {PROFILE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={profiles}
          columns={columns}
          loading={loading}
          emptyMessage="No profiles found"
          actions={(row) => (
            <>
              <button className="action-btn" title="View" onClick={() => navigate(`/profiles/${row.id}`)}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </button>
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
            <span className="pagination-info">Showing {profiles.length} of {total} profiles</span>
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
              <h2 className="modal-title">{editingProfile ? 'Edit Profile' : 'Create Profile'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingProfile ? (
                <>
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
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span>
                      {emailValidation.loading && <span className="validation-icon loading"><div className="spinner" style={{ width: 14, height: 14 }}></div></span>}
                      {emailValidation.valid === true && <span className="validation-icon valid">✓</span>}
                      {emailValidation.valid === false && <span className="validation-icon invalid">✗</span>}
                    </label>
                    <input className={`form-input ${formErrors.email ? 'error' : ''}`} type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} onBlur={(e) => validateEmail(e.target.value)} />
                    {formErrors.email && <div className="form-error">{formErrors.email}</div>}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Phone
                        {phoneValidation.loading && <span className="validation-icon loading"><div className="spinner" style={{ width: 14, height: 14 }}></div></span>}
                        {phoneValidation.valid === true && <span className="validation-icon valid">✓</span>}
                        {phoneValidation.valid === false && <span className="validation-icon invalid">✗</span>}
                      </label>
                      <input className={`form-input ${formErrors.phone ? 'error' : ''}`} value={formData.phone || ''} onChange={(e) => setFormData({ ...formData, phone: e.target.value || null })} onBlur={(e) => validatePhone(e.target.value)} />
                      {formErrors.phone && <div className="form-error">{formErrors.phone}</div>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date of Birth <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.date_of_birth ? 'error' : ''}`} type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} />
                      {formErrors.date_of_birth && <div className="form-error">{formErrors.date_of_birth}</div>}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address Line 1</label>
                    <input className="form-input" value={formData.address_line1 || ''} onChange={(e) => setFormData({ ...formData, address_line1: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address Line 2</label>
                    <input className="form-input" value={formData.address_line2 || ''} onChange={(e) => setFormData({ ...formData, address_line2: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" value={formData.city || ''} onChange={(e) => setFormData({ ...formData, city: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <input className="form-input" value={formData.state || ''} onChange={(e) => setFormData({ ...formData, state: e.target.value || null })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Postal Code</label>
                      <input className="form-input" value={formData.postal_code || ''} onChange={(e) => setFormData({ ...formData, postal_code: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Country</label>
                      <select className="form-select" value={formData.country || 'US'} onChange={(e) => setFormData({ ...formData, country: e.target.value })}>
                        {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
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
                  <div className="form-group">
                    <label className="form-label">Email
                      {emailValidation.loading && <span className="validation-icon loading"><div className="spinner" style={{ width: 14, height: 14 }}></div></span>}
                      {emailValidation.valid === true && <span className="validation-icon valid">✓</span>}
                      {emailValidation.valid === false && <span className="validation-icon invalid">✗</span>}
                    </label>
                    <input className={`form-input ${formErrors.email ? 'error' : ''}`} type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} onBlur={(e) => validateEmail(e.target.value, editingProfile.id)} />
                    {formErrors.email && <div className="form-error">{formErrors.email}</div>}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Phone
                        {phoneValidation.loading && <span className="validation-icon loading"><div className="spinner" style={{ width: 14, height: 14 }}></div></span>}
                        {phoneValidation.valid === true && <span className="validation-icon valid">✓</span>}
                        {phoneValidation.valid === false && <span className="validation-icon invalid">✗</span>}
                      </label>
                      <input className={`form-input ${formErrors.phone ? 'error' : ''}`} value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value || null })} onBlur={(e) => validatePhone(e.target.value, editingProfile.id)} />
                      {formErrors.phone && <div className="form-error">{formErrors.phone}</div>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date of Birth</label>
                      <input className="form-input" type="date" value={editFormData.date_of_birth || ''} onChange={(e) => setEditFormData({ ...editFormData, date_of_birth: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address Line 1</label>
                    <input className="form-input" value={editFormData.address_line1 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line1: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address Line 2</label>
                    <input className="form-input" value={editFormData.address_line2 || ''} onChange={(e) => setEditFormData({ ...editFormData, address_line2: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City</label>
                      <input className="form-input" value={editFormData.city || ''} onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <input className="form-input" value={editFormData.state || ''} onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value || null })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Postal Code</label>
                      <input className="form-input" value={editFormData.postal_code || ''} onChange={(e) => setEditFormData({ ...editFormData, postal_code: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Country</label>
                      <select className="form-select" value={editFormData.country || 'US'} onChange={(e) => setEditFormData({ ...editFormData, country: e.target.value })}>
                        {COUNTRY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={editFormData.status || 'active'} onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as ProfileStatus })}>
                      {PROFILE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingProfile ? handleUpdate : handleCreate}>
                {submitting ? 'Saving...' : (editingProfile ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}