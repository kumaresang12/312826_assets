import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student } from '../api-client';
import type { StudentResponse, StudentUpdate, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';
const CLASS_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const SECTION_OPTIONS = ['A', 'B', 'C', 'D', 'E'];
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<StudentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_student(id);
        setStudent(data);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };
  const openEdit = () => {
    if (!student) return;
    setForm({ name: student.name, roll_number: student.roll_number, class_name: student.class_name, section: student.section, date_of_birth: student.date_of_birth, parent_contact: student.parent_contact, status: student.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id || !form.name || !form.roll_number) { showToast('error', 'Name and Roll Number are required'); return; }
    setSaving(true);
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      showToast('success', 'Student updated');
      setModalOpen(false);
    } catch (e) { showToast('error', (e as Error).message); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!student) return <div className="empty-state"><p>Student not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-label">Name</span>
              <span className="detail-value">{student.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Roll Number</span>
              <span className="detail-value">{student.roll_number}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Class</span>
              <span className="detail-value">{student.class_name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Section</span>
              <span className="detail-value">{student.section}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Date of Birth</span>
              <span className="detail-value">{student.date_of_birth || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Parent Contact</span>
              <span className="detail-value">{student.parent_contact || '-'}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <span className="detail-value"><span className={`pill ${student.status === 'active' ? 'pill-success' : 'pill-gray'}`}>{student.status}</span></span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Created</span>
              <span className="detail-value">{new Date(student.created_at).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Roll Number *</label>
                <input className="form-input" value={form.roll_number || ''} onChange={e => setForm(f => ({ ...f, roll_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select className="form-select" value={form.class_name || ''} onChange={e => setForm(f => ({ ...f, class_name: e.target.value }))}>
                  {CLASS_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <select className="form-select" value={form.section || ''} onChange={e => setForm(f => ({ ...f, section: e.target.value }))}>
                  {SECTION_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input className="form-input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Contact</label>
                <input className="form-input" value={form.parent_contact || ''} onChange={e => setForm(f => ({ ...f, parent_contact: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'active'} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                  {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}