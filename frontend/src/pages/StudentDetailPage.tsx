import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_documents, create_document, update_document, list_student_progress } from '../api-client';
import type { StudentResponse, StudentUpdate, DocumentResponse, DocumentCreate, StudentProgressResponse, DocumentType, DocumentStatus, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [progress, setProgress] = useState<StudentProgressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [form, setForm] = useState<StudentUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'id_card', file_name: '', file_url: '' });
  const [docStatusForm, setDocStatusForm] = useState<{ status: DocumentStatus; reviewer_notes: string }>({ status: 'pending', reviewer_notes: '' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [studentData, docsData, progressData] = await Promise.all([
        get_student(id),
        list_documents({ student_id: id, page_size: 100 }),
        list_student_progress({ student_id: id, page_size: 100 }),
      ]);
      setStudent(studentData);
      setDocuments(docsData.items);
      setProgress(progressData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const openEditModal = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name, last_name: student.last_name, phone: student.phone,
      date_of_birth: student.date_of_birth, address_line1: student.address_line1, address_line2: student.address_line2,
      city: student.city, state: student.state, postal_code: student.postal_code, country: student.country,
      emergency_contact_name: student.emergency_contact_name, emergency_contact_phone: student.emergency_contact_phone,
      emergency_contact_relationship: student.emergency_contact_relationship, accessibility_needs: student.accessibility_needs,
      consent_given: student.consent_given, status: student.status,
    });
    setShowEditModal(true);
  };
  const handleUpdateStudent = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_student(id, form);
      showToast('Student updated successfully', 'success');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openDocModal = () => {
    if (!id) return;
    setDocForm({ student_id: id, document_type: 'id_card', file_name: '', file_url: '' });
    setShowDocModal(true);
  };
  const handleUploadDocument = async () => {
    setSubmitting(true);
    try {
      await create_document(docForm);
      showToast('Document uploaded successfully', 'success');
      setShowDocModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openStatusModal = (doc: DocumentResponse) => {
    setSelectedDoc(doc);
    setDocStatusForm({ status: doc.status, reviewer_notes: doc.reviewer_notes || '' });
    setShowStatusModal(true);
  };
  const handleUpdateDocStatus = async () => {
    if (!selectedDoc) return;
    setSubmitting(true);
    try {
      await update_document(selectedDoc.id, { status: docStatusForm.status, reviewer_notes: docStatusForm.reviewer_notes || null });
      showToast('Document status updated', 'success');
      setShowStatusModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: StudentStatus) => {
    const colors: Record<StudentStatus, string> = { incomplete: 'pill-gray', pending_verification: 'pill-yellow', verified: 'pill-blue', active: 'pill-green' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getDocStatusPill = (status: DocumentStatus) => {
    const colors: Record<DocumentStatus, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[status]}`} style={{ cursor: 'pointer' }}>{status}</span>;
  };
  const getDocTypePill = (type: DocumentType) => {
    const colors: Record<DocumentType, string> = { id_card: 'pill-blue', transcript: 'pill-purple', vaccination_record: 'pill-teal', consent_form: 'pill-orange', other: 'pill-gray' };
    return <span className={`pill ${colors[type]}`}>{type.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading student details...</div>;
  if (!student) return <div className="empty-state"><p>Student not found</p><button className="btn btn-primary" onClick={() => navigate('/students')}>Back to Students</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          {getStatusPill(student.status)}
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Profile</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Profile Information</h2>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Profile Completion</div><div className="detail-value"><div className="progress-bar"><div className="progress-fill" style={{ width: `${student.profile_completion_percentage}%` }}></div></div><div className="progress-text">{student.profile_completion_percentage}%</div></div></div>
        </div>
        <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginTop: '1rem', marginBottom: '0.5rem' }}>Address</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Address Line 1</div><div className="detail-value">{student.address_line1 || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Address Line 2</div><div className="detail-value">{student.address_line2 || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">City</div><div className="detail-value">{student.city || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">State</div><div className="detail-value">{student.state || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Postal Code</div><div className="detail-value">{student.postal_code || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Country</div><div className="detail-value">{student.country || '-'}</div></div>
        </div>
        <h3 style={{ fontSize: '0.875rem', fontWeight: '600', marginTop: '1rem', marginBottom: '0.5rem' }}>Emergency Contact</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{student.emergency_contact_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.emergency_contact_phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Relationship</div><div className="detail-value">{student.emergency_contact_relationship || '-'}</div></div>
        </div>
        {student.accessibility_needs && (<div style={{ marginTop: '1rem' }}><div className="detail-label">Accessibility Needs</div><div className="detail-value">{student.accessibility_needs}</div></div>)}
        <div style={{ marginTop: '1rem' }}><span className={`pill ${student.consent_given ? 'pill-green' : 'pill-red'}`}>{student.consent_given ? 'Consent Given' : 'Consent Not Given'}</span></div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title" style={{ margin: 0, border: 'none', paddingBottom: 0 }}>Documents</h2>
          <button className="btn btn-primary" onClick={openDocModal}>Upload Document</button>
        </div>
        {documents.length === 0 ? (<div className="empty-state"><p>No documents uploaded yet</p></div>) : (
          <table style={{ marginTop: '1rem' }}>
            <thead><tr><th>File</th><th>Type</th><th>Status</th><th>Uploaded</th></tr></thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td>{doc.file_name}</td>
                  <td>{getDocTypePill(doc.document_type)}</td>
                  <td onClick={() => openStatusModal(doc)}>{getDocStatusPill(doc.status)}</td>
                  <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <h2 className="section-title">Orientation Progress</h2>
        {progress.length === 0 ? (<div className="empty-state"><p>No orientation progress yet</p></div>) : (
          <table>
            <thead><tr><th>Module</th><th>Status</th><th>Video Progress</th><th>Quiz Score</th></tr></thead>
            <tbody>
              {progress.map(p => (
                <tr key={p.id}>
                  <td>{p.module_id}</td>
                  <td><span className={`pill ${p.status === 'completed' ? 'pill-green' : p.status === 'in_progress' ? 'pill-yellow' : 'pill-gray'}`}>{p.status.replace('_', ' ')}</span></td>
                  <td><div className="progress-bar"><div className="progress-fill" style={{ width: `${p.video_watch_percentage}%` }}></div></div><div className="progress-text">{p.video_watch_percentage}%</div></td>
                  <td>{p.quiz_score !== null ? `${p.quiz_score}%` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header"><h2 className="modal-title">Edit Student Profile</h2><button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label">First Name <span className="required">*</span></label><input type="text" className="form-input" value={form.first_name || ''} onChange={(e) => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name <span className="required">*</span></label><input type="text" className="form-input" value={form.last_name || ''} onChange={(e) => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={form.date_of_birth || ''} onChange={(e) => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={(e) => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>{STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Address Line 1</label><input type="text" className="form-input" value={form.address_line1 || ''} onChange={(e) => setForm(f => ({ ...f, address_line1: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Address Line 2</label><input type="text" className="form-input" value={form.address_line2 || ''} onChange={(e) => setForm(f => ({ ...f, address_line2: e.target.value || null }))} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label">City</label><input type="text" className="form-input" value={form.city || ''} onChange={(e) => setForm(f => ({ ...f, city: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">State</label><input type="text" className="form-input" value={form.state || ''} onChange={(e) => setForm(f => ({ ...f, state: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Postal Code</label><input type="text" className="form-input" value={form.postal_code || ''} onChange={(e) => setForm(f => ({ ...f, postal_code: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Country</label><input type="text" className="form-input" value={form.country || ''} onChange={(e) => setForm(f => ({ ...f, country: e.target.value || null }))} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label className="form-label">Emergency Contact Name</label><input type="text" className="form-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Emergency Contact Phone</label><input type="tel" className="form-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Relationship</label><input type="text" className="form-input" value={form.emergency_contact_relationship || ''} onChange={(e) => setForm(f => ({ ...f, emergency_contact_relationship: e.target.value || null }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Accessibility Needs</label><textarea className="form-textarea" value={form.accessibility_needs || ''} onChange={(e) => setForm(f => ({ ...f, accessibility_needs: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.consent_given || false} onChange={(e) => setForm(f => ({ ...f, consent_given: e.target.checked }))} /><span>Consent Given</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateStudent} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Upload Document</h2><button className="btn-icon" onClick={() => setShowDocModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type <span className="required">*</span></label><select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">File Name <span className="required">*</span></label><input type="text" className="form-input" value={docForm.file_name} onChange={(e) => setDocForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL <span className="required">*</span></label><input type="url" className="form-input" value={docForm.file_url} onChange={(e) => setDocForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File Size (bytes)</label><input type="number" className="form-input" value={docForm.file_size_bytes || ''} onChange={(e) => setDocForm(f => ({ ...f, file_size_bytes: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={docForm.notes || ''} onChange={(e) => setDocForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUploadDocument} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Update Document Status</h2><button className="btn-icon" onClick={() => setShowStatusModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={docStatusForm.status} onChange={(e) => setDocStatusForm(f => ({ ...f, status: e.target.value as DocumentStatus }))}>{DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Reviewer Notes</label><textarea className="form-textarea" value={docStatusForm.reviewer_notes} onChange={(e) => setDocStatusForm(f => ({ ...f, reviewer_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdateDocStatus} disabled={submitting}>{submitting ? 'Updating...' : 'Update'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}