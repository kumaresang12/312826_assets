import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_student_guardians, create_guardian, update_guardian, delete_guardian, list_enrollments, create_enrollment, list_classes } from '../api-client';
import type { Student, StudentUpdate, Guardian, GuardianCreate, GuardianUpdate, Enrollment, EnrollmentCreate, Class } from '../types';
import { GENDER_OPTIONS, ENROLLMENT_STATUS_OPTIONS, RELATIONSHIP_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'editStudent' | 'addGuardian' | 'editGuardian' | 'addEnrollment' | null>(null);
  const [editGuardian, setEditGuardian] = useState<Guardian | null>(null);
  const [studentForm, setStudentForm] = useState<StudentUpdate>({});
  const [guardianForm, setGuardianForm] = useState<GuardianCreate>({ first_name: '', last_name: '', relationship: 'Guardian', phone: '' });
  const [enrollmentForm, setEnrollmentForm] = useState<EnrollmentCreate>({ student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrolled_date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [s, g, e, c] = await Promise.all([get_student(id), list_student_guardians(id), list_enrollments({ student_id: id }), list_classes({ page_size: 100 })]);
      setStudent(s);
      setGuardians(g);
      setEnrollments(e.items);
      setClasses(c.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const statusPill = (status: string) => {
    const map: Record<string, string> = { Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green', Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const openEditStudent = () => {
    if (!student) return;
    setStudentForm({ first_name: student.first_name, last_name: student.last_name, date_of_birth: student.date_of_birth, gender: student.gender, email: student.email, phone: student.phone, address: student.address, enrollment_status: student.enrollment_status, grade_level: student.grade_level, notes: student.notes });
    setModal('editStudent');
  };
  const handleSaveStudent = async () => {
    if (!id) return;
    setSaving(true);
    try { await update_student(id, studentForm); showToast('Student updated', 'success'); setModal(null); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openAddGuardian = () => { setGuardianForm({ first_name: '', last_name: '', relationship: 'Guardian', phone: '', is_primary: false, is_emergency_contact: false }); setModal('addGuardian'); };
  const openEditGuardianModal = (g: Guardian) => { setEditGuardian(g); setGuardianForm({ first_name: g.first_name, last_name: g.last_name, relationship: g.relationship, phone: g.phone, email: g.email, is_primary: g.is_primary, is_emergency_contact: g.is_emergency_contact }); setModal('editGuardian'); };
  const handleSaveGuardian = async () => {
    if (!id) return;
    setSaving(true);
    try {
      if (modal === 'addGuardian') { await create_guardian(id, guardianForm); showToast('Guardian added', 'success'); }
      else if (editGuardian) { await update_guardian(editGuardian.id, guardianForm as GuardianUpdate); showToast('Guardian updated', 'success'); }
      setModal(null);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDeleteGuardian = async (g: Guardian) => {
    if (!window.confirm(`Remove guardian ${g.first_name} ${g.last_name}?`)) return;
    try { await delete_guardian(g.id); showToast('Guardian removed', 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openAddEnrollment = () => { setEnrollmentForm({ student_id: id!, class_id: '', academic_year: new Date().getFullYear().toString(), status: 'Enrolled', enrolled_date: new Date().toISOString().split('T')[0] }); setModal('addEnrollment'); };
  const handleSaveEnrollment = async () => {
    setSaving(true);
    try { await create_enrollment(enrollmentForm); showToast('Enrolled successfully', 'success'); setModal(null); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const guardianColumns: Column<Guardian>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'relationship', header: 'Relationship' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email', render: (v) => v || '-' },
    { key: 'is_primary', header: 'Primary', render: (v) => v ? <span className="badge badge-green">✓</span> : '-' },
    { key: 'is_emergency_contact', header: 'Emergency', render: (v) => v ? <span className="badge badge-red">📞</span> : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => openEditGuardianModal(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDeleteGuardian(row)}>🗑️</button>
      </div>
    )},
  ];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!student) return <div className="empty-state"><div className="empty-state-text">Student not found</div><button className="btn btn-secondary" onClick={() => navigate('/students')}>Back</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/students')} style={{ marginBottom: 12 }}>← Back</button>
          <h1 className="detail-title">{student.first_name} {student.last_name}</h1>
          <p className="detail-meta">ID: {student.student_id} • Grade {student.grade_level}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-primary" onClick={openEditStudent}>Edit Student</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-item-label">Status</div><div className="detail-item-value">{statusPill(student.enrollment_status)}</div></div>
        <div className="detail-item"><div className="detail-item-label">Date of Birth</div><div className="detail-item-value">{student.date_of_birth}</div></div>
        <div className="detail-item"><div className="detail-item-label">Gender</div><div className="detail-item-value">{student.gender}</div></div>
        <div className="detail-item"><div className="detail-item-label">Email</div><div className="detail-item-value">{student.email || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Phone</div><div className="detail-item-value">{student.phone || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Address</div><div className="detail-item-value">{student.address || '-'}</div></div>
      </div>
      {student.notes && <div className="card" style={{ marginBottom: 24 }}><div className="card-body"><div className="detail-item-label">Notes</div><p>{student.notes}</p></div></div>}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header"><h3 className="card-title">Guardians</h3><button className="btn btn-primary btn-sm" onClick={openAddGuardian}>+ Add Guardian</button></div>
        {guardians.length === 0 ? <div className="empty-state"><div className="empty-state-text">No guardians added</div></div> : <DataTable data={guardians} columns={guardianColumns} keyField="id" />}
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Enrollments</h3><button className="btn btn-primary btn-sm" onClick={openAddEnrollment}>+ Enroll in Class</button></div>
        {enrollments.length === 0 ? <div className="empty-state"><div className="empty-state-text">Not enrolled in any classes</div></div> : (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {enrollments.map(e => {
              const cls = classes.find(c => c.id === e.class_id);
              return (
                <div key={e.id} className="list-card" onClick={() => navigate(`/classes/${e.class_id}`)}>
                  <div className="list-card-info"><div className="list-card-title">{cls?.name || 'Unknown Class'}</div><div className="list-card-subtitle">{e.academic_year} • Enrolled {e.enrolled_date}</div></div>
                  {statusPill(e.status)}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {modal === 'editStudent' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Student</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={studentForm.first_name || ''} onChange={(e) => setStudentForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={studentForm.last_name || ''} onChange={(e) => setStudentForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Date of Birth</label><input type="date" className="form-input" value={studentForm.date_of_birth || ''} onChange={(e) => setStudentForm(f => ({ ...f, date_of_birth: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Gender</label><select className="form-input" value={studentForm.gender || ''} onChange={(e) => setStudentForm(f => ({ ...f, gender: e.target.value as StudentUpdate['gender'] }))}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Grade Level</label><input className="form-input" value={studentForm.grade_level || ''} onChange={(e) => setStudentForm(f => ({ ...f, grade_level: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={studentForm.enrollment_status || ''} onChange={(e) => setStudentForm(f => ({ ...f, enrollment_status: e.target.value as StudentUpdate['enrollment_status'] }))}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={studentForm.email || ''} onChange={(e) => setStudentForm(f => ({ ...f, email: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={studentForm.phone || ''} onChange={(e) => setStudentForm(f => ({ ...f, phone: e.target.value || null }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-input" value={studentForm.address || ''} onChange={(e) => setStudentForm(f => ({ ...f, address: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={studentForm.notes || ''} onChange={(e) => setStudentForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveStudent} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {(modal === 'addGuardian' || modal === 'editGuardian') && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{modal === 'addGuardian' ? 'Add Guardian' : 'Edit Guardian'}</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={guardianForm.first_name} onChange={(e) => setGuardianForm(f => ({ ...f, first_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={guardianForm.last_name} onChange={(e) => setGuardianForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Relationship</label><select className="form-input" value={guardianForm.relationship} onChange={(e) => setGuardianForm(f => ({ ...f, relationship: e.target.value as GuardianCreate['relationship'] }))}>{RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={guardianForm.phone} onChange={(e) => setGuardianForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={guardianForm.email || ''} onChange={(e) => setGuardianForm(f => ({ ...f, email: e.target.value || null }))} /></div>
              <div className="form-row">
                <div className="form-group"><div className="checkbox-group"><input type="checkbox" id="is_primary" checked={guardianForm.is_primary || false} onChange={(e) => setGuardianForm(f => ({ ...f, is_primary: e.target.checked }))} /><label htmlFor="is_primary">Primary Contact</label></div></div>
                <div className="form-group"><div className="checkbox-group"><input type="checkbox" id="is_emergency" checked={guardianForm.is_emergency_contact || false} onChange={(e) => setGuardianForm(f => ({ ...f, is_emergency_contact: e.target.checked }))} /><label htmlFor="is_emergency">Emergency Contact</label></div></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveGuardian} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {modal === 'addEnrollment' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Enroll in Class</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Class</label><select className="form-input" value={enrollmentForm.class_id} onChange={(e) => setEnrollmentForm(f => ({ ...f, class_id: e.target.value }))}><option value="">Select class...</option>{classes.filter(c => c.is_active).map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Academic Year</label><input className="form-input" value={enrollmentForm.academic_year} onChange={(e) => setEnrollmentForm(f => ({ ...f, academic_year: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Enrolled Date</label><input type="date" className="form-input" value={enrollmentForm.enrolled_date} onChange={(e) => setEnrollmentForm(f => ({ ...f, enrolled_date: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-input" value={enrollmentForm.status} onChange={(e) => setEnrollmentForm(f => ({ ...f, status: e.target.value as EnrollmentCreate['status'] }))}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={enrollmentForm.notes || ''} onChange={(e) => setEnrollmentForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveEnrollment} disabled={saving}>{saving ? 'Saving...' : 'Enroll'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}