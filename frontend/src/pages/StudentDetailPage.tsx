import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student } from '../api-client';
import type { StudentResponse, StudentUpdateRequest, StudentStatus } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';

function getStatusPill(status: StudentStatus) {
  const colors: Record<StudentStatus, string> = { active: 'green', inactive: 'gray', graduated: 'blue', withdrawn: 'red' };
  return <span className={`pill pill-${colors[status]}`}>{status}</span>;
}

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<StudentUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await get_student(id);
        setStudent(res);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);

  const showToast = (msg: string, type: string) => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const openEdit = () => {
    if (!student) return;
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone,
      date_of_birth: student.date_of_birth,
      status: student.status,
      program: student.program,
      major: student.major,
      emergency_contact_name: student.emergency_contact_name,
      emergency_contact_phone: student.emergency_contact_phone
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const res = await update_student(id, form);
      setStudent(res);
      showToast('Student updated', 'success');
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="card"><div className="card-body"><div className="skeleton" style={{ height: 200 }} /></div></div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>;
  if (!student) return null;

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Students</button>
      <div className="page-header">
        <h2 className="page-title">{student.first_name} {student.last_name}</h2>
        <button className="btn btn-primary" onClick={openEdit}>Edit Student</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Student ID</div><div className="detail-value">{student.student_id_number}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{student.email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{student.phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{student.date_of_birth}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(student.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Program</div><div className="detail-value">{student.program || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Major</div><div className="detail-value">{student.major || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Attendance</div><div className="detail-value">{student.attendance_percentage !== null ? `${student.attendance_percentage.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{student.emergency_contact_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Emergency Phone</div><div className="detail-value">{student.emergency_contact_phone || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(student.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="input" value={form.first_name || ''} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="input" value={form.last_name || ''} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="input" type="email" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input className="input" type="date" value={form.date_of_birth || ''} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as StudentStatus }))}>
                    {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input className="input" value={form.program || ''} onChange={e => setForm(f => ({ ...f, program: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Major</label>
                  <input className="input" value={form.major || ''} onChange={e => setForm(f => ({ ...f, major: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Emergency Contact</label>
                  <input className="input" value={form.emergency_contact_name || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_name: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Phone</label>
                  <input className="input" value={form.emergency_contact_phone || ''} onChange={e => setForm(f => ({ ...f, emergency_contact_phone: e.target.value || null }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}