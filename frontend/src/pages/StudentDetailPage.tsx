import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_documents, list_student_progress, create_document } from '../api-client';
import type { StudentResponse, StudentUpdate, DocumentResponse, StudentProgressResponse, DocumentCreate, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [progress, setProgress] = useState<StudentProgressResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [editForm, setEditForm] = useState<StudentUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ student_id: '', document_type: 'id_card', file_name: '', file_url: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [s, d, p] = await Promise.all([
          get_student(id),
          list_documents({ student_id: id }),
          list_student_progress({ student_id: id })
        ]);
        setStudent(s);
        setDocuments(d.items);
        setProgress(p.items);
        setEditForm({
          first_name: s.first_name,
          last_name: s.last_name,
          phone: s.phone,
          date_of_birth: s.date_of_birth,
          address_line1: s.address_line1,
          city: s.city,
          state: s.state,
          country: s.country,
          status: s.status
        });
        setDocForm(f => ({ ...f, student_id: id }));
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
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEditSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_student(id, editForm);
      setStudent(updated);
      setShowEditModal(false);
      setToast('Profile updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDocSubmit = async () => {
    setSubmitting(true);
    try {
      await create_document(docForm);
      const d = await list_documents({ student_id: id });
      setDocuments(d.items);
      setShowDocModal(false);
      setDocForm({ student_id: id!, document_type: 'id_card', file_name: '', file_url: '' });
      setToast('Document uploaded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!student) return null;

  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: v => <span className={`badge badge-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  const progressColumns: Column<StudentProgressResponse>[] = [
    { key: 'module_id', header: 'Module ID', render: v => String(v).slice(0, 8) + '...' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'quiz_score', header: 'Quiz Score', render: v => v !== null ? `${v}%` : '-' },
    { key: 'video_watch_percentage', header: 'Video Progress', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}><div className="progress-fill" style={{ width: `${v}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{v}%</span>
      </div>
    )},
    { key: 'completed_at', header: 'Completed', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          <span className={`pill pill-${student.status}`}>{student.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Profile</button>
      </div>
      <div className="card detail-section">
        <h2>Profile Information</h2>
        <div className="detail-grid">
          <div className="detail-item"><label>Email</label><p>{student.email}</p></div>
          <div className="detail-item"><label>Phone</label><p>{student.phone || '-'}</p></div>
          <div className="detail-item"><label>Date of Birth</label><p>{student.date_of_birth || '-'}</p></div>
          <div className="detail-item"><label>Address</label><p>{student.address_line1 || '-'}</p></div>
          <div className="detail-item"><label>City</label><p>{student.city || '-'}</p></div>
          <div className="detail-item"><label>State</label><p>{student.state || '-'}</p></div>
          <div className="detail-item"><label>Country</label><p>{student.country || '-'}</p></div>
          <div className="detail-item"><label>Profile Completion</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
              <div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${student.profile_completion_percentage}%` }} /></div>
              <span>{student.profile_completion_percentage}%</span>
            </div>
          </div>
        </div>
        <h3 style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: 'var(--gray-500)' }}>Emergency Contact</h3>
        <div className="detail-grid">
          <div className="detail-item"><label>Name</label><p>{student.emergency_contact_name || '-'}</p></div>
          <div className="detail-item"><label>Phone</label><p>{student.emergency_contact_phone || '-'}</p></div>
          <div className="detail-item"><label>Relationship</label><p>{student.emergency_contact_relationship || '-'}</p></div>
        </div>
      </div>
      <div className="card detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Documents</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Add Document</button>
        </div>
        <DataTable<DocumentResponse> data={documents} columns={docColumns} keyField="id" />
      </div>
      <div className="card detail-section">
        <h2>Orientation Progress</h2>
        <DataTable<StudentProgressResponse> data={progress} columns={progressColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Profile</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input type="text" className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm({ ...editForm, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input type="text" className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm({ ...editForm, last_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm({ ...editForm, phone: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input type="text" className="form-input" value={editForm.city || ''} onChange={e => setEditForm({ ...editForm, city: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Document</h2>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-select" value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as typeof docForm.document_type })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input type="text" className="form-input" value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input type="text" className="form-input" value={docForm.file_url} onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={docForm.notes || ''} onChange={e => setDocForm({ ...docForm, notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDocSubmit} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}