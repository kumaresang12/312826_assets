import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, update_class, get_class_roster, create_enrollment, list_students } from '../api-client';
import type { Class, ClassUpdate, EnrollmentWithStudent, EnrollmentCreate, Student } from '../types';
import { ENROLLMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<Class | null>(null);
  const [roster, setRoster] = useState<EnrollmentWithStudent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'editClass' | 'addEnrollment' | null>(null);
  const [classForm, setClassForm] = useState<ClassUpdate>({});
  const [enrollmentForm, setEnrollmentForm] = useState<EnrollmentCreate>({ student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrolled_date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, r, s] = await Promise.all([get_class(id), get_class_roster(id), list_students({ page_size: 100 })]);
      setClassData(c);
      setRoster(r);
      setStudents(s.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const statusPill = (status: string) => {
    const map: Record<string, string> = { Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green', Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const openEditClass = () => {
    if (!classData) return;
    setClassForm({ name: classData.name, grade_level: classData.grade_level, teacher_name: classData.teacher_name, room: classData.room, capacity: classData.capacity, is_active: classData.is_active });
    setModal('editClass');
  };
  const handleSaveClass = async () => {
    if (!id) return;
    setSaving(true);
    try { await update_class(id, classForm); showToast('Class updated', 'success'); setModal(null); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openAddEnrollment = () => {
    if (!classData) return;
    setEnrollmentForm({ student_id: '', class_id: id!, academic_year: classData.academic_year, status: 'Enrolled', enrolled_date: new Date().toISOString().split('T')[0] });
    setModal('addEnrollment');
  };
  const handleSaveEnrollment = async () => {
    setSaving(true);
    try { await create_enrollment(enrollmentForm); showToast('Student enrolled', 'success'); setModal(null); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const enrolledStudentIds = roster.map(r => r.student_id);
  const availableStudents = students.filter(s => !enrolledStudentIds.includes(s.id));
  const columns: Column<EnrollmentWithStudent>[] = [
    { key: 'student_code', header: 'ID' },
    { key: 'student_name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'status', header: 'Status', render: (v) => statusPill(v as string) },
    { key: 'enrolled_date', header: 'Enrolled' },
  ];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (!classData) return <div className="empty-state"><div className="empty-state-text">Class not found</div><button className="btn btn-secondary" onClick={() => navigate('/classes')}>Back</button></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/classes')} style={{ marginBottom: 12 }}>← Back</button>
          <h1 className="detail-title">{classData.name}</h1>
          <p className="detail-meta">Code: {classData.code} • {classData.academic_year}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(`/attendance?class_id=${id}`)}>📋 Take Attendance</button>
          <button className="btn btn-primary" onClick={openEditClass}>Edit Class</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-item"><div className="detail-item-label">Grade Level</div><div className="detail-item-value">{classData.grade_level}</div></div>
        <div className="detail-item"><div className="detail-item-label">Teacher</div><div className="detail-item-value">{classData.teacher_name || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Room</div><div className="detail-item-value">{classData.room || '-'}</div></div>
        <div className="detail-item"><div className="detail-item-label">Capacity</div><div className="detail-item-value">{classData.enrolled_count} / {classData.capacity}</div></div>
        <div className="detail-item"><div className="detail-item-label">Status</div><div className="detail-item-value"><span className={`pill ${classData.is_active ? 'pill-green' : 'pill-gray'}`}>{classData.is_active ? 'Active' : 'Inactive'}</span></div></div>
      </div>
      <div className="card">
        <div className="card-header"><h3 className="card-title">Class Roster ({roster.length})</h3><button className="btn btn-primary btn-sm" onClick={openAddEnrollment}>+ Enroll Student</button></div>
        {roster.length === 0 ? <div className="empty-state"><div className="empty-state-text">No students enrolled</div></div> : <DataTable data={roster} columns={columns} keyField="id" onRowClick={(row) => navigate(`/students/${row.student_id}`)} />}
      </div>
      {modal === 'editClass' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Class</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={classForm.name || ''} onChange={(e) => setClassForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Grade Level</label><input className="form-input" value={classForm.grade_level || ''} onChange={(e) => setClassForm(f => ({ ...f, grade_level: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Capacity</label><input type="number" min="1" className="form-input" value={classForm.capacity || 1} onChange={(e) => setClassForm(f => ({ ...f, capacity: parseInt(e.target.value) || 1 }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Teacher Name</label><input className="form-input" value={classForm.teacher_name || ''} onChange={(e) => setClassForm(f => ({ ...f, teacher_name: e.target.value || null }))} /></div>
                <div className="form-group"><label className="form-label">Room</label><input className="form-input" value={classForm.room || ''} onChange={(e) => setClassForm(f => ({ ...f, room: e.target.value || null }))} /></div>
              </div>
              <div className="form-group"><div className="checkbox-group"><input type="checkbox" id="is_active" checked={classForm.is_active || false} onChange={(e) => setClassForm(f => ({ ...f, is_active: e.target.checked }))} /><label htmlFor="is_active">Active</label></div></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveClass} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {modal === 'addEnrollment' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Enroll Student</h3><button className="btn-icon" onClick={() => setModal(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Student</label><select className="form-input" value={enrollmentForm.student_id} onChange={(e) => setEnrollmentForm(f => ({ ...f, student_id: e.target.value }))}><option value="">Select student...</option>{availableStudents.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.student_id})</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Academic Year</label><input className="form-input" value={enrollmentForm.academic_year} onChange={(e) => setEnrollmentForm(f => ({ ...f, academic_year: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Enrolled Date</label><input type="date" className="form-input" value={enrollmentForm.enrolled_date} onChange={(e) => setEnrollmentForm(f => ({ ...f, enrolled_date: e.target.value }))} /></div>
              </div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-input" value={enrollmentForm.status} onChange={(e) => setEnrollmentForm(f => ({ ...f, status: e.target.value as EnrollmentCreate['status'] }))}>{ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button><button className="btn btn-primary" onClick={handleSaveEnrollment} disabled={saving}>{saving ? 'Saving...' : 'Enroll'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}