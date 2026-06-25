import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_profile, update_profile, list_beneficiaries, create_beneficiary, update_beneficiary, delete_beneficiary, validate_profile_email, validate_profile_phone } from '../api-client';
import type { ProfileResponse, ProfileUpdateRequest, BeneficiaryResponse, BeneficiaryCreateRequest, BeneficiaryUpdateRequest, ProfileStatus, Relationship } from '../types';
import { PROFILE_STATUS_OPTIONS, RELATIONSHIP_OPTIONS, COUNTRY_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const formatDateTime = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export default function ProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingBeneficiaries, setLoadingBeneficiaries] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [beneficiaryModalOpen, setBeneficiaryModalOpen] = useState(false);
  const [editingBeneficiary, setEditingBeneficiary] = useState<BeneficiaryResponse | null>(null);
  const [editFormData, setEditFormData] = useState<ProfileUpdateRequest>({});
  const [beneficiaryFormData, setBeneficiaryFormData] = useState<BeneficiaryCreateRequest>({ profile_id: '', first_name: '', last_name: '', relationship: 'spouse', percentage: 0 });
  const [editBeneficiaryFormData, setEditBeneficiaryFormData] = useState<BeneficiaryUpdateRequest>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [emailValidation, setEmailValidation] = useState<{ valid: boolean | null; loading: boolean }>({ valid: null, loading: false });
  const [phoneValidation, setPhoneValidation] = useState<{ valid: boolean | null; loading: boolean }>({ valid: null, loading: false });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) {
      loadProfile(id);
      loadBeneficiaries(id);
    }
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadProfile = async (profileId: string) => {
    setLoading(true);
    try {
      const res = await get_profile(profileId);
      setProfile(res);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadBeneficiaries = async (profileId: string) => {
    setLoadingBeneficiaries(true);
    try {
      const res = await list_beneficiaries({ profile_id: profileId, page_size: 100 });
      setBeneficiaries(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoadingBeneficiaries(false);
    }
  };
  const openEditModal = () => {
    if (!profile) return;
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
    setEditModalOpen(true);
  };
  const validateEmail = async (email: string) => {
    if (!email || !id) return;
    setEmailValidation({ valid: null, loading: true });
    try {
      const res = await validate_profile_email(id, email);
      setEmailValidation({ valid: res.is_valid, loading: false });
      if (!res.is_valid) setFormErrors(e => ({ ...e, email: res.message || 'Invalid email' }));
      else setFormErrors(e => { const { email: _, ...rest } = e; return rest; });
    } catch {
      setEmailValidation({ valid: null, loading: false });
    }
  };
  const validatePhone = async (phone: string) => {
    if (!phone || !id) return;
    setPhoneValidation({ valid: null, loading: true });
    try {
      const res = await validate_profile_phone(id, phone);
      setPhoneValidation({ valid: res.is_valid, loading: false });
      if (!res.is_valid) setFormErrors(e => ({ ...e, phone: res.message || 'Invalid phone' }));
      else setFormErrors(e => { const { phone: _, ...rest } = e; return rest; });
    } catch {
      setPhoneValidation({ valid: null, loading: false });
    }
  };
  const handleUpdateProfile = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_profile(id, editFormData);
      setProfile(updated);
      setToast('Profile updated successfully');
      setEditModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openBeneficiaryModal = () => {
    setEditingBeneficiary(null);
    setBeneficiaryFormData({ profile_id: id || '', first_name: '', last_name: '', relationship: 'spouse', percentage: 0, date_of_birth: null, email: null, phone: null });
    setFormErrors({});
    setBeneficiaryModalOpen(true);
  };
  const openEditBeneficiaryModal = (b: BeneficiaryResponse) => {
    setEditingBeneficiary(b);
    setEditBeneficiaryFormData({ first_name: b.first_name, last_name: b.last_name, relationship: b.relationship, percentage: b.percentage, date_of_birth: b.date_of_birth, email: b.email, phone: b.phone });
    setFormErrors({});
    setBeneficiaryModalOpen(true);
  };
  const handleCreateBeneficiary = async () => {
    const errors: Record<string, string> = {};
    if (!beneficiaryFormData.first_name) errors.first_name = 'Required';
    if (!beneficiaryFormData.last_name) errors.last_name = 'Required';
    if (!beneficiaryFormData.percentage || beneficiaryFormData.percentage <= 0) errors.percentage = 'Must be greater than 0';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setSubmitting(true);
    try {
      await create_beneficiary(beneficiaryFormData);
      setToast('Beneficiary created successfully');
      setBeneficiaryModalOpen(false);
      if (id) loadBeneficiaries(id);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdateBeneficiary = async () => {
    if (!editingBeneficiary) return;
    setSubmitting(true);
    try {
      await update_beneficiary(editingBeneficiary.id, editBeneficiaryFormData);
      setToast('Beneficiary updated successfully');
      setBeneficiaryModalOpen(false);
      if (id) loadBeneficiaries(id);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteBeneficiary = async (b: BeneficiaryResponse) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_beneficiary(b.id);
      setToast('Beneficiary deleted successfully');
      if (id) loadBeneficiaries(id);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const beneficiaryColumns: Column<BeneficiaryResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'relationship', header: 'Relationship', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'percentage', header: 'Percentage', render: (v) => `${Number(v).toFixed(2)}%` },
    { key: 'email', header: 'Email', render: (v) => v || '-' },
    { key: 'phone', header: 'Phone', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (!profile) {
    return <div className="empty-state"><p>Profile not found</p><button className="btn btn-primary" onClick={() => navigate('/profiles')}>Back to Profiles</button></div>;
  }
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{profile.first_name} {profile.last_name}</h1>
          <p className="detail-subtitle">{profile.email}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit Profile</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${profile.status}`}>{profile.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{profile.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(profile.date_of_birth)}</div></div>
            <div className="detail-item"><div className="detail-label">Country</div><div className="detail-value">{profile.country}</div></div>
            <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{[profile.address_line1, profile.address_line2, profile.city, profile.state, profile.postal_code].filter(Boolean).join(', ') || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDateTime(profile.created_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDateTime(profile.updated_at)}</div></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="section-title">
            Beneficiaries ({beneficiaries.length})
            <button className="btn btn-primary btn-sm" onClick={openBeneficiaryModal}>+ Add Beneficiary</button>
          </div>
          <DataTable
            data={beneficiaries}
            columns={beneficiaryColumns}
            loading={loadingBeneficiaries}
            emptyMessage="No beneficiaries found"
            actions={(row) => (
              <>
                <button className="action-btn" title="Edit" onClick={() => openEditBeneficiaryModal(row)}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDeleteBeneficiary(row)}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                </button>
              </>
            )}
          />
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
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
                <input className={`form-input ${formErrors.email ? 'error' : ''}`} type="email" value={editFormData.email || ''} onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} onBlur={(e) => validateEmail(e.target.value)} />
                {formErrors.email && <div className="form-error">{formErrors.email}</div>}
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone
                    {phoneValidation.loading && <span className="validation-icon loading"><div className="spinner" style={{ width: 14, height: 14 }}></div></span>}
                    {phoneValidation.valid === true && <span className="validation-icon valid">✓</span>}
                    {phoneValidation.valid === false && <span className="validation-icon invalid">✗</span>}
                  </label>
                  <input className={`form-input ${formErrors.phone ? 'error' : ''}`} value={editFormData.phone || ''} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value || null })} onBlur={(e) => validatePhone(e.target.value)} />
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
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdateProfile}>{submitting ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {beneficiaryModalOpen && (
        <div className="modal-overlay" onClick={() => setBeneficiaryModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingBeneficiary ? 'Edit Beneficiary' : 'Add Beneficiary'}</h2>
              <button className="modal-close" onClick={() => setBeneficiaryModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingBeneficiary ? (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.first_name ? 'error' : ''}`} value={beneficiaryFormData.first_name} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, first_name: e.target.value })} />
                      {formErrors.first_name && <div className="form-error">{formErrors.first_name}</div>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.last_name ? 'error' : ''}`} value={beneficiaryFormData.last_name} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, last_name: e.target.value })} />
                      {formErrors.last_name && <div className="form-error">{formErrors.last_name}</div>}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Relationship <span className="required">*</span></label>
                      <select className="form-select" value={beneficiaryFormData.relationship} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, relationship: e.target.value as Relationship })}>
                        {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Percentage <span className="required">*</span></label>
                      <input className={`form-input ${formErrors.percentage ? 'error' : ''}`} type="number" step="0.01" min="0.01" max="100" value={beneficiaryFormData.percentage} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, percentage: parseFloat(e.target.value) || 0 })} />
                      {formErrors.percentage && <div className="form-error">{formErrors.percentage}</div>}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input className="form-input" type="date" value={beneficiaryFormData.date_of_birth || ''} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, date_of_birth: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={beneficiaryFormData.email || ''} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, email: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={beneficiaryFormData.phone || ''} onChange={(e) => setBeneficiaryFormData({ ...beneficiaryFormData, phone: e.target.value || null })} />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input className="form-input" value={editBeneficiaryFormData.first_name || ''} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, first_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input className="form-input" value={editBeneficiaryFormData.last_name || ''} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, last_name: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Relationship</label>
                      <select className="form-select" value={editBeneficiaryFormData.relationship || 'spouse'} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, relationship: e.target.value as Relationship })}>
                        {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Percentage</label>
                      <input className="form-input" type="number" step="0.01" min="0.01" max="100" value={editBeneficiaryFormData.percentage || 0} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, percentage: parseFloat(e.target.value) || 0 })} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input className="form-input" type="date" value={editBeneficiaryFormData.date_of_birth || ''} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, date_of_birth: e.target.value || null })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input className="form-input" type="email" value={editBeneficiaryFormData.email || ''} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, email: e.target.value || null })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input className="form-input" value={editBeneficiaryFormData.phone || ''} onChange={(e) => setEditBeneficiaryFormData({ ...editBeneficiaryFormData, phone: e.target.value || null })} />
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setBeneficiaryModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={editingBeneficiary ? handleUpdateBeneficiary : handleCreateBeneficiary}>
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