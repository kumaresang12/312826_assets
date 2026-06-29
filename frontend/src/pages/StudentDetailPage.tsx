import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, send_activation_email, list_verifications, list_consents, create_verification, create_consent } from '../api-client';
import type { StudentResponse, StudentUpdate, VerificationResponse, ConsentResponse, VerificationCreate, ConsentCreate, VerificationMethod, DataCategory, OnboardingStatus, StudentType, VerificationStatus } from '../types';
import { STUDENT_TYPE_OPTIONS, ONBOARDING_STATUS_OPTIONS, VERIFICATION_METHOD_OPTIONS, DATA_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [verifications, setVerifications] = useState<VerificationResponse[]>([]);
  const [consents, setConsents] = useState<ConsentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'verifications' | 'consents'>('verifications');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [verificationForm, setVerificationForm] = useState<VerificationCreate>({ student_id: '', method: 'kba' });
  const [consentForm, setConsentForm] = useState<ConsentCreate>({ student_id: '', third_party_name: '', third_party_email: '', data_categories: [], expires_at: '' });
  const [saving, setSaving] = useState(false);
  const [sendingActivation, setSendingActivation] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [s, v, c] = await Promise.all([
          get_student(id),
          list_verifications({ student_id: id }),
          list_consents({ student_id: id }),
        ]);
        setStudent(s);
        setVerifications(v.items);
        setConsents(c.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!student) return;
    setEditForm({ first_name: student.first_name, last_name: student.last_name, phone_number: student.phone_number, onboarding_status: student.onboarding_status, mfa_enabled: student.mfa_enabled });
    setShowEditModal(true);
  };
  const handleEditSave = async () => {
    if (!student) return;
    setSaving(true);
    try {
      const updated = await update_student(student.id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      showToast('Student updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleSendActivation = async () => {
    if (!student) return;
    setSendingActivation(true);
    try {
      await send_activation_email(student.id);
      showToast('Activation email sent', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSendingActivation(false); }
  };
  const openVerificationModal = () => {
    if (!id) return;
    setVerificationForm({ student_id: id, method: 'kba' });
    setShowVerificationModal(true);
  };
  const handleVerificationSave = async () => {
    setSaving(true);
    try {
      const created = await create_verification(verificationForm);
      setVerifications(v => [created, ...v]);
      setShowVerificationModal(false);
      showToast('Verification created', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openConsentModal = () => {
    if (!id) return;
    setConsentForm({ student_id: id, third_party_name: '', third_party_email: '', data_categories: [], expires_at: '' });
    setShowConsentModal(true);
  };
  const handleConsentSave = async () => {
    setSaving(true);
    try {
      const created = await create_consent(consentForm);
      setConsents(c => [created, ...c]);
      setShowConsentModal(false);
      showToast('Consent created', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const toggleCategory = (cat: DataCategory) => {
    setConsentForm(f => ({
      ...f,
      data_categories: f.data_categories.includes(cat) ? f.data_categories.filter(c => c !== cat) : [...f.data_categories, cat],
    }));
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!student) return <div className="empty-state">Student not found</div>;
  const getStatusPill = (status: string, type: 'onboarding' | 'verification' | 'type') => {
    if (type === 'onboarding') {
      const map: Record<string, string> = { pending: 'pill-yellow', in_progress: 'pill-blue', completed: 'pill-green', suspended: 'pill-red' };
      return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
    }
    if (type === 'verification') {
      const map: Record<string, string> = { unverified: 'pill-gray', pending_review: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
      return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
    }
    const map: Record<string, string> = { first_year: 'pill-blue', transfer: 'pill-purple', graduate: 'pill-indigo', international: 'pill-teal' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const verificationColumns: Column<VerificationResponse>[] = [
    { key: 'method', header: 'Method', render: v => <span className="pill pill-gray">{v}</span> },
    { key: 'status', header: 'Status', render: v => {
      const map: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'created_at', header: 'Submitted', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'reviewed_at', header: 'Reviewed', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  const consentColumns: Column<ConsentResponse>[] = [
    { key: 'third_party_name', header: 'Third Party' },
    { key: 'data_categories', header: 'Categories', render: v => (
      <div className="category-pills">{(v as string[]).map(c => <span key={c} className="category-pill">{c.replace('_', ' ')}</span>)}</div>
    )},
    { key: 'status', header: 'Status', render: v => {
      const map: Record<string, string> = { active: 'pill-green', revoked: 'pill-red', expired: 'pill-gray' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'expires_at', header: 'Expires', render: v => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="detail-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        <button className="btn btn-primary" disabled={sendingActivation} onClick={handleSendActivation}>
          {sendingActivation ? 'Sending...' : 'Send Activation'}
        </button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><label>Email</label><p>{student.email}</p></div>
            <div className="detail-item"><label>Type</label><p>{getStatusPill(student.student_type, 'type')}</p></div>
            <div className="detail-item"><label>Date of Birth</label><p>{student.date_of_birth}</p></div>
            <div className="detail-item"><label>Phone</label><p>{student.phone_number || '-'}</p></div>
            <div className="detail-item"><label>Student ID</label><p>{student.student_id_number || '-'}</p></div>
            <div className="detail-item"><label>Onboarding</label><p>{getStatusPill(student.onboarding_status, 'onboarding')}</p></div>
            <div className="detail-item"><label>Verification</label><p>{getStatusPill(student.verification_status, 'verification')}</p></div>
            <div className="detail-item"><label>Email Verified</label><p>{student.email_verified ? 'Yes' : 'No'}</p></div>
            <div className="detail-item"><label>MFA Enabled</label><p>{student.mfa_enabled ? 'Yes' : 'No'}</p></div>
            <div className="detail-item"><label>Progress</label><p><div className="progress-bar" style={{ width: 100 }}><div className="progress-fill" style={{ width: `${student.onboarding_progress}%` }} /></div><span className="progress-text">{student.onboarding_progress}%</span></p></div>
            <div className="detail-item"><label>Created</label><p>{new Date(student.created_at).toLocaleString()}</p></div>
            <div className="detail-item"><label>Activation Sent</label><p>{student.activation_sent_at ? new Date(student.activation_sent_at).toLocaleString() : '-'}</p></div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="tabs">
            <button className={`tab ${activeTab === 'verifications' ? 'active' : ''}`} onClick={() => setActiveTab('verifications')}>Verifications</button>
            <button className={`tab ${activeTab === 'consents' ? 'active' : ''}`} onClick={() => setActiveTab('consents')}>Consents</button>
          </div>
          {activeTab === 'verifications' && (
            <div>
              <div className="section-title"><span>Verifications</span><button className="btn btn-primary btn-sm" onClick={openVerificationModal}>+ Add Verification</button></div>
              <DataTable data={verifications} columns={verificationColumns} keyField="id" emptyMessage="No verifications found" />
            </div>
          )}
          {activeTab === 'consents' && (
            <div>
              <div className="section-title"><span>Consents</span><button className="btn btn-primary btn-sm" onClick={openConsentModal}>+ Add Consent</button></div>
              <DataTable data={consents} columns={consentColumns} keyField="id" emptyMessage="No consents found" />
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Student</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone_number || ''} onChange={e => setEditForm({ ...editForm, phone_number: e.target.value || null })} /></div>
              <div className="form-group"><label className="form-label">Onboarding Status</label>
                <select className="form-select" value={editForm.onboarding_status || ''} onChange={e => setEditForm({ ...editForm, onboarding_status: e.target.value as OnboardingStatus })}>
                  {ONBOARDING_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={editForm.mfa_enabled || false} onChange={e => setEditForm({ ...editForm, mfa_enabled: e.target.checked })} /> MFA Enabled</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleEditSave}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showVerificationModal && (
        <div className="modal-overlay" onClick={() => setShowVerificationModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Verification</h3><button className="modal-close" onClick={() => setShowVerificationModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Method</label>
                <select className="form-select" value={verificationForm.method} onChange={e => setVerificationForm({ ...verificationForm, method: e.target.value as VerificationMethod })}>
                  {VERIFICATION_METHOD_OPTIONS.map(o => <option key={o} value={o}>{o.replace('_', ' ')}</option>)}
                </select>
              </div>
              {verificationForm.method === 'kba' && (
                <div className="form-group"><label className="form-label">SSN Last 4</label><input className="form-input" maxLength={4} value={verificationForm.ssn_last_four || ''} onChange={e => setVerificationForm({ ...verificationForm, ssn_last_four: e.target.value || null })} /></div>
              )}
              {verificationForm.method === 'photo_id' && (
                <div className="form-group"><label className="form-label">Document URL</label><input className="form-input" value={verificationForm.document_url || ''} onChange={e => setVerificationForm({ ...verificationForm, document_url: e.target.value || null })} /></div>
              )}
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={verificationForm.notes || ''} onChange={e => setVerificationForm({ ...verificationForm, notes: e.target.value || null })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerificationModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleVerificationSave}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showConsentModal && (
        <div className="modal-overlay" onClick={() => setShowConsentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Consent</h3><button className="modal-close" onClick={() => setShowConsentModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Third Party Name</label><input className="form-input" value={consentForm.third_party_name} onChange={e => setConsentForm({ ...consentForm, third_party_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Third Party Email</label><input className="form-input" type="email" value={consentForm.third_party_email} onChange={e => setConsentForm({ ...consentForm, third_party_email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Data Categories</label>
                <div className="checkbox-group">{DATA_CATEGORY_OPTIONS.map(c => (
                  <label key={c} className="checkbox-label"><input type="checkbox" checked={consentForm.data_categories.includes(c)} onChange={() => toggleCategory(c)} />{c.replace('_', ' ')}</label>
                ))}</div>
              </div>
              <div className="form-group"><label className="form-label">Purpose</label><textarea className="form-textarea" value={consentForm.purpose || ''} onChange={e => setConsentForm({ ...consentForm, purpose: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Expires At</label><input className="form-input" type="datetime-local" value={consentForm.expires_at} onChange={e => setConsentForm({ ...consentForm, expires_at: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowConsentModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || consentForm.data_categories.length === 0} onClick={handleConsentSave}>{saving ? 'Saving...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}