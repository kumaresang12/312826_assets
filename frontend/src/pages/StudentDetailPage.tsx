import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_documents, create_document, update_document } from '../api-client';
import type { StudentResponse, StudentUpdate, DocumentResponse, DocumentCreate, DocumentUpdate, DocumentType, DocumentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'id_proof', file_name: '', file_url: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, d] = await Promise.all([get_student(id), list_documents({ student_id: id })]);
      setStudent(s);
      setDocuments(d.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!student) return;
    setEditForm({
      first_name: student.first_name, last_name: student.last_name, phone: student.phone || '',
      program: student.program, address: student.address || '', status: student.status,
      emergency_contact_name: student.emergency_contact_name || '', emergency_contact_phone: student.emergency_contact_phone || ''
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_student(id, editForm);
      setToast('Student updated');
      setShowEditModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const openDocUpload = () => {
    setDocForm({ student_id: id!, document_type: 'id_proof', file_name: '', file_url: '', notes: '' });
    setShowDocModal(true);
  };
  const handleDocSubmit = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      setToast('Document uploaded');
      setShowDocModal(false);
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDocAction = async (docId: string, status: DocumentStatus) => {
    try {
      const data: DocumentUpdate = { status };
      await update_document(docId, data);
      setToast(`Document ${status}`);
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!student) return <div className="card">Student not found</div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Student Number</div><div className="detail-value">{student.student_number}</div></div>
          <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth}</div></div>
          <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{student.program}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${student.status}`}>{student.status.replace(/_/g, ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{student.address || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{student.emergency_contact_name || '-'} {student.emergency_contact_phone ? `(${student.emergency_contact_phone})` : ''}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(student.created_at).toLocaleString()}</div></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title" style={{ margin: 0, border: 0, padding: 0 }}>Documents</h2>
          <button className="btn btn-primary btn-sm" onClick={openDocUpload}>+ Upload Document</button>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">No documents uploaded</div>
        ) : (
          <div className="table-container" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>File Name</th><th>Type</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {documents.map(doc => (
                  <tr key={doc.id}>
                    <td>{doc.file_name}</td>
                    <td>{doc.document_type.replace(/_/g, ' ')}</td>
                    <td><span className={`pill pill-${doc.status}`}>{doc.status.replace(/_/g, ' ')}</span></td>
                    <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions">
                        {doc.status === 'pending_review' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => handleDocAction(doc.id, 'approved')}>Approve</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDocAction(doc.id, 'rejected')}>Reject</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input className="form-input" value={editForm.program || ''} onChange={e => setEditForm({ ...editForm, program: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm({ ...editForm, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as typeof editForm.status })}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input className="form-input" value={editForm.emergency_contact_name || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input className="form-input" value={editForm.emergency_contact_phone || ''} onChange={e => setEditForm({ ...editForm, emergency_contact_phone: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-select" value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input className="form-input" value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input className="form-input" value={docForm.file_url} onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm({ ...docForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDocSubmit} disabled={saving || !docForm.file_name || !docForm.file_url}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}