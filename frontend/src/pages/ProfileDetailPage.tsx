import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_profile, update_profile, review_profile, list_emergency_contacts, create_emergency_contact, update_emergency_contact, delete_emergency_contact, list_documents, create_document, verify_document, delete_document } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { GENDER_OPTIONS, ENROLLMENT_STATUS_OPTIONS, CITIZENSHIP_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
import type { ProfileResponse, ProfileUpdate, EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate, DocumentResponse, DocumentCreate, Gender, EnrollmentStatus, CitizenshipStatus, DocumentType, VerificationStatus, SubmissionStatus } from '../types';
export default function ProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [contacts, setContacts] = useState<EmergencyContactResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showEditContactModal, setShowEditContactModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyDocModal, setShowVerifyDocModal] = useState(false);
  const [editForm, setEditForm] = useState<ProfileUpdate>({});
  const [rejectionReason, setRejectionReason] = useState('');
  const [contactForm, setContactForm] = useState<EmergencyContactCreate>({ profile_id: '', contact_name: '', relationship: '', phone_number: '' });
  const [editContactForm, setEditContactForm] = useState<EmergencyContactUpdate>({});
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [docForm, setDocForm] = useState<DocumentCreate>({ profile_id: '', document_type: 'government_id', file_name: '', file_url: '', file_size: 0 });
  const [verifyDocId, setVerifyDocId] = useState<string | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<'verified' | 'rejected'>('verified');
  const [verifyReason, setVerifyReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [profileData, contactsData, docsData] = await Promise.all([
          get_profile(id),
          list_emergency_contacts({ profile_id: id }),
          list_documents({ profile_id: id }),
        ]);
        setProfile(profileData);
        setContacts(contactsData.items);
        setDocuments(docsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const reloadContacts = async () => {
    if (!id) return;
    try {
      const res = await list_emergency_contacts({ profile_id: id });
      setContacts(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const reloadDocuments = async () => {
    if (!id) return;
    try {
      const res = await list_documents({ profile_id: id });
      setDocuments(res.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEditProfile = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_profile(id, editForm);
      setProfile(updated);
      setShowEditModal(false);
      setToast('Profile updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await review_profile(id, 'approved');
      setProfile(updated);
      setToast('Profile approved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await review_profile(id, 'rejected', rejectionReason);
      setProfile(updated);
      setShowRejectModal(false);
      setRejectionReason('');
      setToast('Profile rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateContact = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_emergency_contact({ ...contactForm, profile_id: id });
      setShowContactModal(false);
      setContactForm({ profile_id: '', contact_name: '', relationship: '', phone_number: '' });
      setToast('Contact added');
      reloadContacts();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditContact = async () => {
    if (!editingContactId) return;
    setSubmitting(true);
    try {
      await update_emergency_contact(editingContactId, editContactForm);
      setShowEditContactModal(false);
      setEditingContactId(null);
      setToast('Contact updated');
      reloadContacts();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteContact = async (contactId: string) => {
    if (!window.confirm('Delete this contact?')) return;
    try {
      await delete_emergency_contact(contactId);
      setToast('Contact deleted');
      reloadContacts();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateDocument = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_document({ ...docForm, profile_id: id });
      setShowDocModal(false);
      setDocForm({ profile_id: '', document_type: 'government_id', file_name: '', file_url: '', file_size: 0 });
      setToast('Document added');
      reloadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleVerifyDocument = async () => {
    if (!verifyDocId) return;
    setSubmitting(true);
    try {
      await verify_document(verifyDocId, verifyStatus, verifyStatus === 'rejected' ? verifyReason : undefined);
      setShowVerifyDocModal(false);
      setVerifyDocId(null);
      setVerifyReason('');
      setToast('Document verification updated');
      reloadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDocument = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast('Document deleted');
      reloadDocuments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = () => {
    if (!profile) return;
    setEditForm({
      first_name: profile.first_name,
      middle_name: profile.middle_name,
      last_name: profile.last_name,
      preferred_name: profile.preferred_name,
      date_of_birth: profile.date_of_birth,
      gender: profile.gender,
      pronouns: profile.pronouns,
      phone_number: profile.phone_number,
      degree_program: profile.degree_program,
      major: profile.major,
      minor: profile.minor,
      expected_graduation: profile.expected_graduation,
      enrollment_status: profile.enrollment_status,
      is_transfer_student: profile.is_transfer_student,
      is_first_generation: profile.is_first_generation,
      permanent_address: profile.permanent_address,
      current_address: profile.current_address,
      citizenship_status: profile.citizenship_status,
      visa_type: profile.visa_type,
      sevis_id: profile.sevis_id,
    });
    setShowEditModal(true);
  };
  const openEditContactModal = (contact: EmergencyContactResponse) => {
    setEditingContactId(contact.id);
    setEditContactForm({
      contact_name: contact.contact_name,
      relationship: contact.relationship,
      phone_number: contact.phone_number,
      email: contact.email,
      address: contact.address,
      is_primary: contact.is_primary,
    });
    setShowEditContactModal(true);
  };
  const openVerifyDocModal = (docId: string) => {
    setVerifyDocId(docId);
    setVerifyStatus('verified');
    setVerifyReason('');
    setShowVerifyDocModal(true);
  };
  const getStatusPill = (status: SubmissionStatus) => {
    const cls = status === 'draft' ? 'pill-gray' : status === 'submitted' ? 'pill-blue' : status === 'approved' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getVerificationPill = (status: VerificationStatus) => {
    const cls = status === 'pending' ? 'pill-yellow' : status === 'verified' ? 'pill-green' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const contactColumns: Column<EmergencyContactResponse>[] = [
    { key: 'contact_name', header: 'Name' },
    { key: 'relationship', header: 'Relationship' },
    { key: 'phone_number', header: 'Phone' },
    { key: 'is_primary', header: 'Primary', render: (v) => v ? '✅' : '-' },
  ];
  const documentColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'verification_status', header: 'Status', render: (v) => getVerificationPill(v as VerificationStatus) },
    { key: 'file_size', header: 'Size', render: (v) => `${Math.round(Number(v) / 1024)} KB` },
    { key: 'created_at', header: 'Uploaded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!profile) return null;
  return (
    <div>
      <button className="back-link" onClick={() => navigate('/profiles')}>← Back to Profiles</button>
      <div className="page-header">
        <h1 className="page-title">{profile.first_name} {profile.last_name}</h1>
        <div className="actions">
          {profile.submission_status === 'submitted' && (
            <>
              <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>✅ Approve</button>
              <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>❌ Reject</button>
            </>
          )}
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit Profile</button>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Personal Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(profile.submission_status)}</div></div>
          <div className="detail-item"><div className="detail-label">First Name</div><div className="detail-value">{profile.first_name}</div></div>
          <div className="detail-item"><div className="detail-label">Middle Name</div><div className="detail-value">{profile.middle_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Last Name</div><div className="detail-value">{profile.last_name}</div></div>
          <div className="detail-item"><div className="detail-label">Preferred Name</div><div className="detail-value">{profile.preferred_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{profile.date_of_birth || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{profile.gender || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Pronouns</div><div className="detail-value">{profile.pronouns || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{profile.phone_number}</div></div>
        </div>
        <h3 className="section-title">Academic Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Degree Program</div><div className="detail-value">{profile.degree_program || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Major</div><div className="detail-value">{profile.major || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Minor</div><div className="detail-value">{profile.minor || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Expected Graduation</div><div className="detail-value">{profile.expected_graduation || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Enrollment Status</div><div className="detail-value">{profile.enrollment_status ? profile.enrollment_status.replace('_', ' ') : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Transfer Student</div><div className="detail-value">{profile.is_transfer_student ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">First Generation</div><div className="detail-value">{profile.is_first_generation ? 'Yes' : 'No'}</div></div>
        </div>
        <h3 className="section-title">Address & Citizenship</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Permanent Address</div><div className="detail-value">{profile.permanent_address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Current Address</div><div className="detail-value">{profile.current_address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Citizenship Status</div><div className="detail-value">{profile.citizenship_status ? profile.citizenship_status.replace('_', ' ') : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Visa Type</div><div className="detail-value">{profile.visa_type || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">SEVIS ID</div><div className="detail-value">{profile.sevis_id || '-'}</div></div>
        </div>
        {profile.rejection_reason && (
          <>
            <h3 className="section-title">Rejection Reason</h3>
            <p style={{ color: 'var(--danger)' }}>{profile.rejection_reason}</p>
          </>
        )}
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Emergency Contacts ({contacts.length})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowContactModal(true)}>+ Add Contact</button>
        </div>
        <DataTable
          data={contacts}
          columns={contactColumns}
          actions={(row) => (
            <div className="actions">
              <button className="icon-btn" onClick={() => openEditContactModal(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDeleteContact(row.id)} title="Delete">🗑️</button>
            </div>
          )}
        />
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 className="section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Documents ({documents.length})</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setShowDocModal(true)}>+ Upload Document</button>
        </div>
        <DataTable
          data={documents}
          columns={documentColumns}
          actions={(row) => (
            <div className="actions">
              <button className="icon-btn" onClick={() => openVerifyDocModal(row.id)} title="Verify">✅</button>
              <button className="icon-btn danger" onClick={() => handleDeleteDocument(row.id)} title="Delete">🗑️</button>
            </div>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Middle Name</label><input className="form-input" value={editForm.middle_name || ''} onChange={(e) => setEditForm({ ...editForm, middle_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Preferred Name</label><input className="form-input" value={editForm.preferred_name || ''} onChange={(e) => setEditForm({ ...editForm, preferred_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={editForm.date_of_birth || ''} onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={editForm.gender || ''} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as Gender })}><option value="">Select...</option>{GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Pronouns</label><input className="form-input" value={editForm.pronouns || ''} onChange={(e) => setEditForm({ ...editForm, pronouns: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={editForm.phone_number || ''} onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Degree Program</label><input className="form-input" value={editForm.degree_program || ''} onChange={(e) => setEditForm({ ...editForm, degree_program: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Major</label><input className="form-input" value={editForm.major || ''} onChange={(e) => setEditForm({ ...editForm, major: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Minor</label><input className="form-input" value={editForm.minor || ''} onChange={(e) => setEditForm({ ...editForm, minor: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Expected Graduation</label><input type="date" className="form-input" value={editForm.expected_graduation || ''} onChange={(e) => setEditForm({ ...editForm, expected_graduation: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Enrollment Status</label><select className="form-select" value={editForm.enrollment_status || ''} onChange={(e) => setEditForm({ ...editForm, enrollment_status: e.target.value as EnrollmentStatus })}><option value="">Select...</option>{ENROLLMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Citizenship</label><select className="form-select" value={editForm.citizenship_status || ''} onChange={(e) => setEditForm({ ...editForm, citizenship_status: e.target.value as CitizenshipStatus })}><option value="">Select...</option>{CITIZENSHIP_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Permanent Address</label><input className="form-input" value={editForm.permanent_address || ''} onChange={(e) => setEditForm({ ...editForm, permanent_address: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Current Address</label><input className="form-input" value={editForm.current_address || ''} onChange={(e) => setEditForm({ ...editForm, current_address: e.target.value })} /></div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.is_transfer_student || false} onChange={(e) => setEditForm({ ...editForm, is_transfer_student: e.target.checked })} /><label>Transfer Student</label></div>
                <div className="form-group form-checkbox"><input type="checkbox" checked={editForm.is_first_generation || false} onChange={(e) => setEditForm({ ...editForm, is_first_generation: e.target.checked })} /><label>First Generation</label></div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditProfile} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Profile</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason</label>
                <textarea className="form-input" rows={4} value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Please provide a reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {showContactModal && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Emergency Contact</h2>
              <button className="modal-close" onClick={() => setShowContactModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Contact Name</label><input className="form-input" value={contactForm.contact_name} onChange={(e) => setContactForm({ ...contactForm, contact_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Relationship</label><input className="form-input" value={contactForm.relationship} onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Phone Number</label><input className="form-input" value={contactForm.phone_number} onChange={(e) => setContactForm({ ...contactForm, phone_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={contactForm.email || ''} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={contactForm.address || ''} onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={contactForm.is_primary || false} onChange={(e) => setContactForm({ ...contactForm, is_primary: e.target.checked })} /><label>Primary Contact</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowContactModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateContact} disabled={submitting || !contactForm.contact_name || !contactForm.relationship || !contactForm.phone_number}>{submitting ? 'Adding...' : 'Add Contact'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditContactModal && (
        <div className="modal-overlay" onClick={() => setShowEditContactModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Emergency Contact</h2>
              <button className="modal-close" onClick={() => setShowEditContactModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Contact Name</label><input className="form-input" value={editContactForm.contact_name || ''} onChange={(e) => setEditContactForm({ ...editContactForm, contact_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Relationship</label><input className="form-input" value={editContactForm.relationship || ''} onChange={(e) => setEditContactForm({ ...editContactForm, relationship: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Phone Number</label><input className="form-input" value={editContactForm.phone_number || ''} onChange={(e) => setEditContactForm({ ...editContactForm, phone_number: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={editContactForm.email || ''} onChange={(e) => setEditContactForm({ ...editContactForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={editContactForm.address || ''} onChange={(e) => setEditContactForm({ ...editContactForm, address: e.target.value })} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={editContactForm.is_primary || false} onChange={(e) => setEditContactForm({ ...editContactForm, is_primary: e.target.checked })} /><label>Primary Contact</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditContactModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditContact} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>{DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={docForm.file_name} onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })} placeholder="document.pdf" /></div>
              <div className="form-group"><label className="form-label required">File URL</label><input className="form-input" value={docForm.file_url} onChange={(e) => setDocForm({ ...docForm, file_url: e.target.value })} placeholder="https://..." /></div>
              <div className="form-group"><label className="form-label required">File Size (bytes)</label><input className="form-input" type="number" value={docForm.file_size || ''} onChange={(e) => setDocForm({ ...docForm, file_size: Number(e.target.value) })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateDocument} disabled={submitting || !docForm.file_name || !docForm.file_url || !docForm.file_size}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {showVerifyDocModal && (
        <div className="modal-overlay" onClick={() => setShowVerifyDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => setShowVerifyDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Decision</label><select className="form-select" value={verifyStatus} onChange={(e) => setVerifyStatus(e.target.value as 'verified' | 'rejected')}>{VERIFICATION_STATUS_OPTIONS.filter((s) => s !== 'pending').map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              {verifyStatus === 'rejected' && (
                <div className="form-group"><label className="form-label">Rejection Reason</label><textarea className="form-input" rows={3} value={verifyReason} onChange={(e) => setVerifyReason(e.target.value)} /></div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerifyDocument} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}