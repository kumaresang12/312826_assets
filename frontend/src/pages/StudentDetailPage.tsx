import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_student_guardians, create_guardian, update_guardian, delete_guardian } from '../api-client';
import type { Student, StudentUpdate, Guardian, GuardianCreate, GuardianUpdate } from '../types';
import { GENDER_OPTIONS, ENROLLMENT_STATUS_OPTIONS, RELATIONSHIP_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);
  const [studentForm, setStudentForm] = useState<StudentUpdate>({});
  const [guardianForm, setGuardianForm] = useState<GuardianCreate>({
    first_name: '', last_name: '', relationship: 'Mother', phone: '', email: '', is_primary: false, is_emergency_contact: false
  });
  const [submitting, setSubmitting] = useState(false);
  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, g] = await Promise.all([get_student(id), list_student_guardians(id)]);
      setStudent(s);
      setGuardians(g);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditStudent = () => {
    if (!student) return;
    setStudentForm({
      first_name: student.first_name, last_name: student.last_name, date_of_birth: student.date_of_birth,
      gender: student.gender, email: student.email, phone: student.phone, address: student.address,
      enrollment_status: student.enrollment_status, grade_level: student.grade_level, notes: student.notes
    });
    setShowEditModal(true);
  };
  const handleUpdateStudent = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_student(id, studentForm);
      setToast({ message: 'Student updated', type: 'success' });
      setShowEditModal(false);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const openAddGuardian = () => {
    setEditingGuardian(null);
    setGuardianForm({ first_name: '', last_name: '', relationship: 'Mother', phone: '', email: '', is_primary: false, is_emergency_contact: false });
    setShowGuardianModal(true);
  };
  const openEditGuardian = (g: Guardian) => {
    setEditingGuardian(g);
    setGuardianForm({
      first_name: g.first_name, last_name: g.last_name, relationship: g.relationship,
      phone: g.phone, email: g.email || '', is_primary: g.is_primary, is_emergency_contact: g.is_emergency_contact
    });
    setShowGuardianModal(true);
  };
  const handleSaveGuardian = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      if (editingGuardian) {
        const updateData: GuardianUpdate = { ...guardianForm };
        await update_guardian(editingGuardian.id, updateData);
        setToast({ message: 'Guardian updated', type: 'success' });
      } else {
        await create_guardian(id, guardianForm);
        setToast({ message: 'Guardian added', type: 'success' });
      }
      setShowGuardianModal(false);
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setSubmitting(false); }
  };
  const handleDeleteGuardian = async (gid: string) => {
    if (!window.confirm('Delete this guardian?')) return;
    try {
      await delete_guardian(gid);
      setToast({ message: 'Guardian deleted', type: 'success' });
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const togglePrimary = async (g: Guardian) => {
    try {
      await update_guardian(g.id, { is_primary: !g.is_primary });
      fetchData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const getStatusBadgeClass = (status: string): string => {
    switch (status) {
      case 'Prospective': return 'badge-gray';
      case 'Enrolled': return 'badge-blue';
      case 'Active': return 'badge-green';
      case 'Inactive': return 'badge-yellow';
      case 'Graduated': return 'badge-purple';
      case 'Transferred': return 'badge-orange';
      default: return 'badge-gray';
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error || !student) return <div className="empty-state"><div className="empty-state-title">Error</div><p className="empty-state-text">{error || 'Student not found'}</p></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-header-left">
          <button className="back-btn" onClick={() => navigate('/students')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <div>
            <h1 className="page-title">{student.first_name} {student.last_name}</h1>
            <p className="page-subtitle">Student ID: {student.student_id}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditStudent}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Edit
        </button>
      </div>
      <div className="detail-grid">
        <div className="card">
          <h3 className="section-title">Personal Information</h3>
          <div className="detail-field">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{student.date_of_birth}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Gender</div>
            <div className="detail-value">{student.gender}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{student.phone || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Address</div>
            <div className="detail-value">{student.address || '—'}</div>
          </div>
        </div>
        <div className="card">
          <h3 className="section-title">Academic Information</h3>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`badge ${getStatusBadgeClass(student.enrollment_status)}`}>{student.enrollment_status}</span></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Grade Level</div>
            <div className="detail-value">{student.grade_level || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Notes</div>
            <div className="detail-value">{student.notes || '—'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleDateString()}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Guardians</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddGuardian}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Guardian
          </button>
        </div>
        {guardians.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👨‍👩‍👧</div>
            <div className="empty-state-title">No guardians</div>
            <p className="empty-state-text">Add a guardian for this student</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relationship</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Badges</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {guardians.map(g => (
                  <tr key={g.id}>
                    <td style={{ fontWeight: 500 }}>{g.first_name} {g.last_name}</td>
                    <td>{g.relationship}</td>
                    <td>{g.phone}</td>
                    <td>{g.email || '—'}</td>
                    <td>
                      {g.is_primary && <span className="badge badge-blue" style={{ marginRight: '6px', cursor: 'pointer' }} onClick={() => togglePrimary(g)}>Primary</span>}
                      {g.is_emergency_contact && <span className="badge badge-red">Emergency</span>}
                    </td>
                    <td>
                      <div className="actions">
                        <button className="action-btn" onClick={() => openEditGuardian(g)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button className="action-btn danger" onClick={() => handleDeleteGuardian(g.id)}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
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
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input type="text" className="form-input" value={studentForm.first_name || ''} onChange={e => setStudentForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input type="text" className="form-input" value={studentForm.last_name || ''} onChange={e => setStudentForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" className="form-input" value={studentForm.date_of_birth || ''} onChange={e => setStudentForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-input" value={studentForm.gender || ''} onChange={e => setStudentForm(f => ({ ...f, gender: e.target.value as typeof f.gender }))}>
                    {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={studentForm.email || ''} onChange={e => setStudentForm(f => ({ ...f, email: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="text" className="form-input" value={studentForm.phone || ''} onChange={e => setStudentForm(f => ({ ...f, phone: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Enrollment Status</label>
                  <select className="form-input" value={studentForm.enrollment_status || ''} onChange={e => setStudentForm(f => ({ ...f, enrollment_status: e.target.value as typeof f.enrollment_status }))}>
                    {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <input type="text" className="form-input" value={studentForm.grade_level || ''} onChange={e => setStudentForm(f => ({ ...f, grade_level: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-input" rows={2} value={studentForm.address || ''} onChange={e => setStudentForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" rows={2} value={studentForm.notes || ''} onChange={e => setStudentForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateStudent} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showGuardianModal && (
        <div className="modal-overlay" onClick={() => setShowGuardianModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingGuardian ? 'Edit Guardian' : 'Add Guardian'}</h3>
              <button className="modal-close" onClick={() => setShowGuardianModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input type="text" className="form-input" value={guardianForm.first_name} onChange={e => setGuardianForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input type="text" className="form-input" value={guardianForm.last_name} onChange={e => setGuardianForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Relationship</label>
                  <select className="form-input" value={guardianForm.relationship} onChange={e => setGuardianForm(f => ({ ...f, relationship: e.target.value as typeof f.relationship }))}>
                    {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input type="text" className="form-input" value={guardianForm.phone} onChange={e => setGuardianForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={guardianForm.email || ''} onChange={e => setGuardianForm(f => ({ ...f, email: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" id="is_primary" checked={guardianForm.is_primary} onChange={e => setGuardianForm(f => ({ ...f, is_primary: e.target.checked }))} />
                  <label className="checkbox-label" htmlFor="is_primary">Primary Contact</label>
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" className="checkbox" id="is_emergency" checked={guardianForm.is_emergency_contact} onChange={e => setGuardianForm(f => ({ ...f, is_emergency_contact: e.target.checked }))} />
                  <label className="checkbox-label" htmlFor="is_emergency">Emergency Contact</label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowGuardianModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveGuardian} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}