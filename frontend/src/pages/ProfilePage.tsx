import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, get_student_profile, update_student_profile, list_documents, create_document, delete_document, verify_document } from '../api-client';
import type { StudentResponse, StudentUpdate, ProfileResponse, ProfileUpdate, DocumentResponse, DocumentCreate, DocumentVerification, Status, Gender, Education, DocumentType, MimeType, VerificationAction } from '../types';
import { STATUS_OPTIONS, GENDER_OPTIONS, EDUCATION_OPTIONS, DOCUMENT_TYPE_OPTIONS, MIME_TYPE_OPTIONS, VERIFICATION_ACTION_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditStudentModal, setShowEditStudentModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<DocumentResponse | null>(null);
  const [editStudentForm, setEditStudentForm] = useState<StudentUpdate>({});
  const [editProfileForm, setEditProfileForm] = useState<ProfileUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'identity', file_name: '', file_url: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ verification_status: 'verified' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, p, d] = await Promise.all([
        get_student(id),
        get_student_profile(id),
        list_documents({ student_id: id }),
      ]);
      setStudent(s);
      setProfile(p);
      setDocuments(d.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditStudentModal = () => {
    if (!student) return;
    setEditStudentForm({
      full_name: student.full_name,
      date_of_birth: student.date_of_birth,
      phone_number: student.phone_number,
      nationality: student.nationality,
      status: student.status,
    });
    setShowEditStudentModal(true);
  };
  const openEditProfileModal = () => {
    if (!profile) return;
    setEditProfileForm({
      gender: profile.gender,
      address_line_1: profile.address_line_1,
      address_line_2: profile.address_line_2,
      city: profile.city,
      state_province: profile.state_province,
      postal_code: profile.postal_code,
      country: profile.country,
      emergency_contact_name: profile.emergency_contact_name,
      emergency_contact_phone: profile.emergency_contact_phone,
      emergency_contact_relationship: profile.emergency_contact_relationship,
      highest_education: profile.highest_education,
      institution_name: profile.institution_name,
      graduation_year: profile.graduation_year,
    });
    setShowEditProfileModal(true);
  };
  const handleEditStudent = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_student(id, editStudentForm);
      setShowEditStudentModal(false);
      setToast('Student updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditProfile = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_student_profile(id, editProfileForm);
      setShowEditProfileModal(false);
      setToast('Profile updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAddDoc = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_document({ ...docForm, student_id: id });
      setShowAddDocModal(false);
      setDocForm({ student_id: '', document_type: 'identity', file_name: '', file_url: '' });
      setToast('Document added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document ${doc.file_name}?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openVerifyModal = (doc: DocumentResponse) => {
    setVerifyingDoc(doc);
    setVerifyForm({ verification_status: 'verified' });
    setShowVerifyModal(true);
  };
  const handleVerify = async () => {
    if (!verifyingDoc) return;
    setSubmitting(true);
    try {
      await verify_document(verifyingDoc.id, verifyForm);
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      setToast('Document verification updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!student || !profile) return null;
  return (
    <div>
      <button className="btn btn-secondary back-btn" onClick={() => navigate('/students')}>← Back to Students</button>
      <div className="page-header">
        <h1 className="page-title">{student.full_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEditStudentModal}>Edit Student</button>
          <button className="btn btn-secondary" onClick={openEditProfileModal}>Edit Profile</button>
        </div>
      </div>
      <div className="card detail-section">
        <h2 className="detail-section-title">Student Information</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Student ID</div><div className="detail-value">{student.student_id}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone_number || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Nationality</div><div className="detail-value">{student.nationality || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${student.status}`}>{student.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Profile Status</div><div className="detail-value"><span className={`pill pill-${student.profile_status}`}>{student.profile_status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Profile Completion</div><div className="detail-value"><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${student.profile_completion_percent}%` }}></div></div><span>{student.profile_completion_percent}%</span></div></div></div>
          <div className="detail-item"><div className="detail-label">Email Verified</div><div className="detail-value">{student.email_verified ? '✓ Yes' : '✗ No'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(student.created_at).toLocaleString()}</div></div>
        </div>
      </div>
      <div className="card detail-section">
        <h2 className="detail-section-title">Profile Details</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{profile.gender || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{[profile.address_line_1, profile.address_line_2].filter(Boolean).join(', ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{profile.city || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">State/Province</div><div className="detail-value">{profile.state_province || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Postal Code</div><div className="detail-value">{profile.postal_code || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Country</div><div className="detail-value">{profile.country || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{profile.emergency_contact_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Phone</div><div className="detail-value">{profile.emergency_contact_phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Relationship</div><div className="detail-value">{profile.emergency_contact_relationship || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Highest Education</div><div className="detail-value">{profile.highest_education || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Institution</div><div className="detail-value">{profile.institution_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Graduation Year</div><div className="detail-value">{profile.graduation_year || '-'}</div></div>
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="detail-section-title" style={{ margin: 0, border: 'none', padding: 0 }}>Documents</h2>
          <button className="btn btn-primary" onClick={() => setShowAddDocModal(true)}>+ Add Document</button>
        </div>
        {documents.length === 0 ? <div className="empty-state">No documents uploaded</div> : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map(doc => (
                  <tr key={doc.id}>
                    <td>{doc.file_name}</td>
                    <td><span className={`pill pill-${doc.document_type}`}>{doc.document_type}</span></td>
                    <td><span className={`pill pill-${doc.verification_status}`}>{doc.verification_status}</span></td>
                    <td>{doc.file_size_bytes ? `${(doc.file_size_bytes / 1024).toFixed(1)} KB` : '-'}</td>
                    <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-sm btn-secondary" onClick={() => openVerifyModal(doc)}>Verify</button>
                        <button className="icon-btn danger" onClick={() => handleDeleteDoc(doc)}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditStudentModal && (
        <div className="modal-overlay" onClick={() => setShowEditStudentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditStudentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={editStudentForm.full_name || ''} onChange={e => setEditStudentForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input type="date" className="form-input" value={editStudentForm.date_of_birth || ''} onChange={e => setEditStudentForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" className="form-input" value={editStudentForm.phone_number || ''} onChange={e => setEditStudentForm(f => ({ ...f, phone_number: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input type="text" className="form-input" value={editStudentForm.nationality || ''} onChange={e => setEditStudentForm(f => ({ ...f, nationality: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editStudentForm.status || ''} onChange={e => setEditStudentForm(f => ({ ...f, status: e.target.value as Status }))}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditStudentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditStudent} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditProfileModal && (
        <div className="modal-overlay" onClick={() => setShowEditProfileModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setShowEditProfileModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-select" value={editProfileForm.gender || ''} onChange={e => setEditProfileForm(f => ({ ...f, gender: e.target.value as Gender || null }))}>
                  <option value="">Select...</option>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input type="text" className="form-input" value={editProfileForm.address_line_1 || ''} onChange={e => setEditProfileForm(f => ({ ...f, address_line_1: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 2</label>
                <input type="text" className="form-input" value={editProfileForm.address_line_2 || ''} onChange={e => setEditProfileForm(f => ({ ...f, address_line_2: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input type="text" className="form-input" value={editProfileForm.city || ''} onChange={e => setEditProfileForm(f => ({ ...f, city: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State/Province</label>
                <input type="text" className="form-input" value={editProfileForm.state_province || ''} onChange={e => setEditProfileForm(f => ({ ...f, state_province: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input type="text" className="form-input" value={editProfileForm.postal_code || ''} onChange={e => setEditProfileForm(f => ({ ...f, postal_code: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input type="text" className="form-input" value={editProfileForm.country || ''} onChange={e => setEditProfileForm(f => ({ ...f, country: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input type="text" className="form-input" value={editProfileForm.emergency_contact_name || ''} onChange={e => setEditProfileForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input type="text" className="form-input" value={editProfileForm.emergency_contact_phone || ''} onChange={e => setEditProfileForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship</label>
                <input type="text" className="form-input" value={editProfileForm.emergency_contact_relationship || ''} onChange={e => setEditProfileForm(f => ({ ...f, emergency_contact_relationship: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Highest Education</label>
                <select className="form-select" value={editProfileForm.highest_education || ''} onChange={e => setEditProfileForm(f => ({ ...f, highest_education: e.target.value as Education || null }))}>
                  <option value="">Select...</option>
                  {EDUCATION_OPTIONS.map(ed => <option key={ed} value={ed}>{ed}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Institution Name</label>
                <input type="text" className="form-input" value={editProfileForm.institution_name || ''} onChange={e => setEditProfileForm(f => ({ ...f, institution_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Graduation Year</label>
                <input type="number" className="form-input" value={editProfileForm.graduation_year || ''} onChange={e => setEditProfileForm(f => ({ ...f, graduation_year: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditProfileModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditProfile} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAddDocModal && (
        <div className="modal-overlay" onClick={() => setShowAddDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="modal-close" onClick={() => setShowAddDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-select" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input type="text" className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input type="text" className="form-input" value={docForm.file_url} onChange={e => setDocForm(f => ({ ...f, file_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File Size (bytes)</label>
                <input type="number" className="form-input" value={docForm.file_size_bytes || ''} onChange={e => setDocForm(f => ({ ...f, file_size_bytes: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">MIME Type</label>
                <select className="form-select" value={docForm.mime_type || ''} onChange={e => setDocForm(f => ({ ...f, mime_type: e.target.value as MimeType || undefined }))}>
                  <option value="">Select...</option>
                  {MIME_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddDoc} disabled={submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Verify Document</h2>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>File: <strong>{verifyingDoc.file_name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Verification Status</label>
                <select className="form-select" value={verifyForm.verification_status} onChange={e => setVerifyForm(f => ({ ...f, verification_status: e.target.value as VerificationAction }))}>
                  {VERIFICATION_ACTION_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              {verifyForm.verification_status === 'rejected' && (
                <div className="form-group">
                  <label className="form-label required">Rejection Reason</label>
                  <textarea className="form-textarea" value={verifyForm.rejection_reason || ''} onChange={e => setVerifyForm(f => ({ ...f, rejection_reason: e.target.value || null }))}></textarea>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Reviewer Notes</label>
                <textarea className="form-textarea" value={verifyForm.reviewer_notes || ''} onChange={e => setVerifyForm(f => ({ ...f, reviewer_notes: e.target.value || null }))}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerify} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}