import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student } from '../api-client';
import type { StudentResponse, StudentUpdateRequest } from '../types';
import { GRADE_LEVEL_OPTIONS, STUDENT_STATUS_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<StudentUpdateRequest>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_student(id);
        setStudent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      grade_level: student.grade_level,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone,
      medical_notes: student.medical_notes,
      allergies: student.allergies,
      status: student.status,
    });
    setModalOpen(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_student(id, form);
      setStudent(updated);
      setModalOpen(false);
      setToast('Student updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!student) return null;
  const statusColors: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', transferred: 'pill-blue', graduated: 'pill-purple' };
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{student.first_name} {student.last_name}</h1>
          <div className="detail-subtitle">Student #{student.student_number}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-section">
            <h3>Basic Information</h3>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill ${statusColors[student.status]}`}>{student.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Grade Level</div>
              <div className="detail-value">{student.grade_level}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{student.date_of_birth}</div>
            </div>
          </div>
          <div className="detail-section">
            <h3>Emergency Contact</h3>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{student.emergency_contact_name || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{student.emergency_contact_phone || '-'}</div>
            </div>
          </div>
          <div className="detail-section">
            <h3>Medical Information</h3>
            <div className="detail-item">
              <div className="detail-label">Medical Notes</div>
              <div className="detail-value">{student.medical_notes || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Allergies</div>
              <div className="detail-value">{student.allergies || '-'}</div>
            </div>
          </div>
          <div className="detail-section">
            <h3>Record Information</h3>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>First Name</label>
                <input type="text" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Last Name</label>
                <input type="text" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date of Birth</label>
                <input type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Grade Level</label>
                <select value={form.grade_level || ''} onChange={e => setForm(f => ({ ...f, grade_level: e.target.value }))}>
                  {GRADE_LEVEL_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentUpdateRequest['status'] }))}>
                {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Emergency Contact Name</label>
                <input type="text" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label>Emergency Contact Phone</label>
                <input type="text" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
              </div>
            </div>
            <div className="form-group">
              <label>Medical Notes</label>
              <textarea rows={2} value={form.medical_notes || ''} onChange={e => setForm(f => ({ ...f, medical_notes: e.target.value || null }))} />
            </div>
            <div className="form-group">
              <label>Allergies</label>
              <input type="text" value={form.allergies || ''} onChange={e => setForm(f => ({ ...f, allergies: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}