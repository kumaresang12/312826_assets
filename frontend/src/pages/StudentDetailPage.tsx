import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, update_student, list_student_guardians, add_guardian, update_guardian, delete_guardian, list_enrollments, create_enrollment, list_classes } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Student, StudentUpdate, Guardian, GuardianCreate, GuardianUpdate, Enrollment, EnrollmentCreate, Class } from '../types';
import { ENROLLMENT_STATUS_OPTIONS, GENDER_OPTIONS, RELATIONSHIP_OPTIONS } from '../types';
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditStudent, setShowEditStudent] = useState(false);
  const [showGuardianModal, setShowGuardianModal] = useState(false);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [editGuardian, setEditGuardian] = useState<Guardian | null>(null);
  const [studentForm, setStudentForm] = useState<StudentUpdate>({});
  const [guardianForm, setGuardianForm] = useState<GuardianCreate>({ first_name: '', last_name: '', relationship: 'Mother', phone: '' });
  const [enrollmentForm, setEnrollmentForm] = useState<EnrollmentCreate>({ student_id: '', class_id: '', academic_year: '', status: 'Enrolled', enrollment_date: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (!id) return;
    const loadData = async () => {
      setLoading(true);
      try {
        const [studentData, guardiansData, enrollmentsData, classesData] = await Promise.all([
          get_student(id),
          list_student_guardians(id),
          list_enrollments({ student_id: id }),
          list_classes()
        ]);
        setStudent(studentData);
        setGuardians(guardiansData);
        setEnrollments(enrollmentsData.items);
        setClasses(classesData.items);
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditStudent = () => {
    if (!student) return;
    setStudentForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      enrollment_status: student.enrollment_status,
      grade_level: student.grade_level,
      email: student.email || undefined,
      phone: student.phone || undefined,
      address: student.address || undefined,
      notes: student.notes || undefined
    });
    setShowEditStudent(true);
  };
  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_student(id, studentForm);
      setStudent(updated);
      setShowEditStudent(false);
      showToast('Student updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openGuardianModal = (guardian?: Guardian) => {
    if (guardian) {
      setEditGuardian(guardian);
      setGuardianForm({
        first_name: guardian.first_name,
        last_name: guardian.last_name,
        relationship: guardian.relationship,
        phone: guardian.phone,
        email: guardian.email || undefined,
        is_primary: guardian.is_primary,
        is_emergency_contact: guardian.is_emergency_contact
      });
    } else {
      setEditGuardian(null);
      setGuardianForm({ first_name: '', last_name: '', relationship: 'Mother', phone: '' });
    }
    setShowGuardianModal(true);
  };
  const handleGuardianSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      if (editGuardian) {
        const updateData: GuardianUpdate = { ...guardianForm };
        await update_guardian(editGuardian.id, updateData);
        showToast('Guardian updated', 'success');
      } else {
        await add_guardian(id, guardianForm);
        showToast('Guardian added', 'success');
      }
      setShowGuardianModal(false);
      const newGuardians = await list_student_guardians(id);
      setGuardians(newGuardians);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteGuardian = async (guardian: Guardian) => {
    if (!window.confirm(`Delete guardian "${guardian.first_name} ${guardian.last_name}"?`)) return;
    try {
      await delete_guardian(guardian.id);
      setGuardians(guardians.filter(g => g.id !== guardian.id));
      showToast('Guardian deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEnrollmentModal = () => {
    if (!id) return;
    setEnrollmentForm({
      student_id: id,
      class_id: classes[0]?.id || '',
      academic_year: new Date().getFullYear().toString(),
      status: 'Enrolled',
      enrollment_date: new Date().toISOString().split('T')[0]
    });
    setShowEnrollmentModal(true);
  };
  const handleEnrollmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_enrollment(enrollmentForm);
      setShowEnrollmentModal(false);
      showToast('Enrollment created', 'success');
      if (id) {
        const res = await list_enrollments({ student_id: id });
        setEnrollments(res.items);
      }
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green',
      Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getClassName = (classId: string) => classes.find(c => c.id === classId)?.name || classId;
  const guardianColumns: Column<Guardian>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'relationship', header: 'Relationship' },
    { key: 'phone', header: 'Phone' },
    { key: 'email', header: 'Email', render: v => v || '-' },
    { key: 'is_primary', header: 'Primary', render: v => v ? <span className="pill pill-blue">Primary</span> : '-' },
    { key: 'is_emergency_contact', header: 'Emergency', render: v => v ? <span className="pill pill-red">Emergency</span> : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn-icon" onClick={() => openGuardianModal(row)}>✎</button>
        <button className="btn-icon danger" onClick={() => handleDeleteGuardian(row)}>×</button>
      </div>
    )}
  ];
  const enrollmentColumns: Column<Enrollment>[] = [
    { key: 'class_id', header: 'Class', render: v => getClassName(v as string) },
    { key: 'academic_year', header: 'Year' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'enrollment_date', header: 'Enrolled' }
  ];
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!student) return <div className="card"><div className="card-body">Student not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-avatar">{student.first_name[0]}{student.last_name[0]}</div>
          <div className="detail-info">
            <h1>{student.first_name} {student.last_name}</h1>
            <p className="detail-subtitle">{student.student_id_number || 'No ID'} • {student.grade_level} • {getStatusPill(student.enrollment_status)}</p>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>← Back</button>
          <button className="btn btn-primary" onClick={openEditStudent}>Edit Student</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header"><h2 className="card-title">Student Information</h2></div>
        <div className="card-body">
          <div className="info-grid">
            <div className="info-item"><span className="info-label">Date of Birth</span><span className="info-value">{student.date_of_birth}</span></div>
            <div className="info-item"><span className="info-label">Gender</span><span className="info-value">{student.gender}</span></div>
            <div className="info-item"><span className="info-label">Email</span><span className="info-value">{student.email || '-'}</span></div>
            <div className="info-item"><span className="info-label">Phone</span><span className="info-value">{student.phone || '-'}</span></div>
            <div className="info-item"><span className="info-label">Address</span><span className="info-value">{student.address || '-'}</span></div>
            <div className="info-item"><span className="info-label">Notes</span><span className="info-value">{student.notes || '-'}</span></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h2 className="card-title">Guardians</h2>
          <button className="btn btn-sm btn-primary" onClick={() => openGuardianModal()}>+ Add Guardian</button>
        </div>
        <div className="card-body">
          <DataTable data={guardians} columns={guardianColumns} emptyMessage="No guardians" emptyIcon="👨‍👩‍👧" />
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Enrollments</h2>
          <button className="btn btn-sm btn-primary" onClick={openEnrollmentModal}>+ Add Enrollment</button>
        </div>
        <div className="card-body">
          <DataTable data={enrollments} columns={enrollmentColumns} onRowClick={(row) => navigate(`/classes/${row.class_id}`)} emptyMessage="No enrollments" emptyIcon="📚" />
        </div>
      </div>
      {showEditStudent && (
        <div className="modal-overlay" onClick={() => setShowEditStudent(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button className="modal-close" onClick={() => setShowEditStudent(false)}>×</button>
            </div>
            <form onSubmit={handleUpdateStudent}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" className="form-input" value={studentForm.first_name || ''} onChange={e => setStudentForm({ ...studentForm, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" className="form-input" value={studentForm.last_name || ''} onChange={e => setStudentForm({ ...studentForm, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" className="form-input" value={studentForm.date_of_birth || ''} onChange={e => setStudentForm({ ...studentForm, date_of_birth: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={studentForm.gender || ''} onChange={e => setStudentForm({ ...studentForm, gender: e.target.value as StudentUpdate['gender'] })}>
                      {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Grade Level</label>
                    <input type="text" className="form-input" value={studentForm.grade_level || ''} onChange={e => setStudentForm({ ...studentForm, grade_level: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={studentForm.enrollment_status || ''} onChange={e => setStudentForm({ ...studentForm, enrollment_status: e.target.value as StudentUpdate['enrollment_status'] })}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={studentForm.email || ''} onChange={e => setStudentForm({ ...studentForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input type="text" className="form-input" value={studentForm.phone || ''} onChange={e => setStudentForm({ ...studentForm, phone: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea className="form-textarea" value={studentForm.address || ''} onChange={e => setStudentForm({ ...studentForm, address: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={studentForm.notes || ''} onChange={e => setStudentForm({ ...studentForm, notes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditStudent(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showGuardianModal && (
        <div className="modal-overlay" onClick={() => setShowGuardianModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editGuardian ? 'Edit Guardian' : 'Add Guardian'}</h2>
              <button className="modal-close" onClick={() => setShowGuardianModal(false)}>×</button>
            </div>
            <form onSubmit={handleGuardianSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={guardianForm.first_name} onChange={e => setGuardianForm({ ...guardianForm, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={guardianForm.last_name} onChange={e => setGuardianForm({ ...guardianForm, last_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Relationship <span className="required">*</span></label>
                    <select className="form-select" required value={guardianForm.relationship} onChange={e => setGuardianForm({ ...guardianForm, relationship: e.target.value as GuardianCreate['relationship'] })}>
                      {RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={guardianForm.phone} onChange={e => setGuardianForm({ ...guardianForm, phone: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-input" value={guardianForm.email || ''} onChange={e => setGuardianForm({ ...guardianForm, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <div className="form-checkbox-group">
                      <input type="checkbox" className="form-checkbox" checked={guardianForm.is_primary || false} onChange={e => setGuardianForm({ ...guardianForm, is_primary: e.target.checked })} />
                      <label className="form-label">Primary Contact</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <div className="form-checkbox-group">
                      <input type="checkbox" className="form-checkbox" checked={guardianForm.is_emergency_contact || false} onChange={e => setGuardianForm({ ...guardianForm, is_emergency_contact: e.target.checked })} />
                      <label className="form-label">Emergency Contact</label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowGuardianModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEnrollmentModal && (
        <div className="modal-overlay" onClick={() => setShowEnrollmentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Enrollment</h2>
              <button className="modal-close" onClick={() => setShowEnrollmentModal(false)}>×</button>
            </div>
            <form onSubmit={handleEnrollmentSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Class <span className="required">*</span></label>
                    <select className="form-select" required value={enrollmentForm.class_id} onChange={e => setEnrollmentForm({ ...enrollmentForm, class_id: e.target.value })}>
                      <option value="">Select Class</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name} - {c.grade_level}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Academic Year <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={enrollmentForm.academic_year} onChange={e => setEnrollmentForm({ ...enrollmentForm, academic_year: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="required">*</span></label>
                    <select className="form-select" required value={enrollmentForm.status} onChange={e => setEnrollmentForm({ ...enrollmentForm, status: e.target.value as EnrollmentCreate['status'] })}>
                      {ENROLLMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Enrollment Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={enrollmentForm.enrollment_date} onChange={e => setEnrollmentForm({ ...enrollmentForm, enrollment_date: e.target.value })} />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={enrollmentForm.notes || ''} onChange={e => setEnrollmentForm({ ...enrollmentForm, notes: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEnrollmentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}