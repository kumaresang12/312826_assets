import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, get_class_students, get_class_teachers, update_class, list_students, list_teachers, assign_student_to_class, remove_student_from_class, assign_teacher_to_class, remove_teacher_from_class } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, ClassUpdate, StudentResponse, TeacherResponse, ClassStatus } from '../types';
import { CLASS_STATUS_OPTIONS } from '../types';

export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [teachers, setTeachers] = useState<TeacherResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ClassUpdate>({});
  const [addStudentModal, setAddStudentModal] = useState(false);
  const [addTeacherModal, setAddTeacherModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<StudentResponse[]>([]);
  const [availableTeachers, setAvailableTeachers] = useState<TeacherResponse[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [cls, studentsRes, teachersRes] = await Promise.all([
        get_class(id),
        get_class_students(id),
        get_class_teachers(id)
      ]);
      setClassData(cls);
      setStudents(studentsRes.items);
      setTeachers(teachersRes.items);
      setEditForm({
        name: cls.name,
        grade_level: cls.grade_level,
        academic_year: cls.academic_year,
        status: cls.status,
      });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleEditClass = async () => {
    if (!id) return;
    try {
      await update_class(id, editForm);
      showToast('Class updated!', 'success');
      setEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openAddStudentModal = async () => {
    try {
      const res = await list_students({ enrollment_status: 'enrolled', page_size: 100 });
      const enrolledIds = new Set(students.map((s) => s.id));
      setAvailableStudents(res.items.filter((s) => !enrolledIds.has(s.id)));
      setAddStudentModal(true);
      setSelectedStudentId('');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAddStudent = async () => {
    if (!id || !selectedStudentId) return;
    try {
      await assign_student_to_class(selectedStudentId, id);
      showToast('Student added!', 'success');
      setAddStudentModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRemoveStudent = async (studentId: string) => {
    if (!id || !window.confirm('Remove this student from the class?')) return;
    try {
      await remove_student_from_class(studentId, id);
      showToast('Student removed!', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openAddTeacherModal = async () => {
    try {
      const res = await list_teachers({ status: 'active', page_size: 100 });
      const assignedIds = new Set(teachers.map((t) => t.id));
      setAvailableTeachers(res.items.filter((t) => !assignedIds.has(t.id)));
      setAddTeacherModal(true);
      setSelectedTeacherId('');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAddTeacher = async () => {
    if (!id || !selectedTeacherId) return;
    try {
      await assign_teacher_to_class(id, selectedTeacherId);
      showToast('Teacher assigned!', 'success');
      setAddTeacherModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRemoveTeacher = async (teacherId: string) => {
    if (!id || !window.confirm('Remove this teacher from the class?')) return;
    try {
      await remove_teacher_from_class(id, teacherId);
      showToast('Teacher removed!', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const studentColumns: Column<StudentResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'grade_level', header: 'Grade Level' },
    { key: 'enrollment_status', header: 'Status', render: (val) => (
      <span className={`pill ${val === 'enrolled' ? 'pill-success' : val === 'withdrawn' ? 'pill-danger' : 'pill-info'}`}>{String(val)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={() => handleRemoveStudent(row.id)}>❌</button>
    )},
  ];
  const teacherColumns: Column<TeacherResponse>[] = [
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: (val) => (
      <span className={`pill ${val === 'active' ? 'pill-success' : 'pill-gray'}`}>{String(val)}</span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-ghost btn-icon" onClick={() => handleRemoveTeacher(row.id)}>❌</button>
    )},
  ];
  if (loading) {
    return <div className="empty-state"><div className="loading-spinner"></div><p>Loading...</p></div>;
  }
  if (!classData) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Class not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/classes')}>Back to Classes</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/classes')}>← Back</button>
          <h2 className="page-title">{classData.name}</h2>
          <span className={`pill ${classData.status === 'active' ? 'pill-success' : 'pill-gray'}`}>{classData.status}</span>
        </div>
        <button className="btn btn-primary" onClick={() => setEditModal(true)}>Edit Class</button>
      </div>
      <div className="card" style={{ marginBottom: 'var(--spacing-lg)' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><label>Name</label><span>{classData.name}</span></div>
            <div className="detail-item"><label>Grade Level</label><span>{classData.grade_level}</span></div>
            <div className="detail-item"><label>Academic Year</label><span>{classData.academic_year}</span></div>
            <div className="detail-item"><label>Students</label><span>{classData.student_count}</span></div>
            <div className="detail-item"><label>Teachers</label><span>{classData.teacher_count}</span></div>
          </div>
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Students ({students.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddStudentModal}>+ Add Student</button>
        </div>
        <div className="card">
          <div className="card-body">
            {students.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-title">No students enrolled</p>
                <p className="empty-state-text">Add students to this class.</p>
                <button className="btn btn-primary" onClick={openAddStudentModal}>Add Student</button>
              </div>
            ) : (
              <DataTable data={students} columns={studentColumns} keyField="id" />
            )}
          </div>
        </div>
      </div>
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Teachers ({teachers.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={openAddTeacherModal}>+ Add Teacher</button>
        </div>
        <div className="card">
          <div className="card-body">
            {teachers.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-title">No teachers assigned</p>
                <p className="empty-state-text">Assign teachers to this class.</p>
                <button className="btn btn-primary" onClick={openAddTeacherModal}>Add Teacher</button>
              </div>
            ) : (
              <DataTable data={teachers} columns={teacherColumns} keyField="id" />
            )}
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-backdrop" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
              <button className="modal-close" onClick={() => setEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Grade Level *</label>
                <input className="form-input" value={editForm.grade_level || ''} onChange={(e) => setEditForm({ ...editForm, grade_level: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Academic Year *</label>
                <input className="form-input" value={editForm.academic_year || ''} onChange={(e) => setEditForm({ ...editForm, academic_year: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ClassStatus })}>
                  {CLASS_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditClass}>Save</button>
            </div>
          </div>
        </div>
      )}
      {addStudentModal && (
        <div className="modal-backdrop" onClick={() => setAddStudentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Student to Class</h3>
              <button className="modal-close" onClick={() => setAddStudentModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Student</label>
                <select className="form-select" value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
                  <option value="">-- Select a student --</option>
                  {availableStudents.map((s) => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
                </select>
              </div>
              {availableStudents.length === 0 && <p style={{ color: 'var(--color-gray-500)' }}>All enrolled students are already in this class.</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAddStudentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddStudent} disabled={!selectedStudentId}>Add</button>
            </div>
          </div>
        </div>
      )}
      {addTeacherModal && (
        <div className="modal-backdrop" onClick={() => setAddTeacherModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Teacher to Class</h3>
              <button className="modal-close" onClick={() => setAddTeacherModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Teacher</label>
                <select className="form-select" value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)}>
                  <option value="">-- Select a teacher --</option>
                  {availableTeachers.map((t) => <option key={t.id} value={t.id}>{t.last_name}, {t.first_name}</option>)}
                </select>
              </div>
              {availableTeachers.length === 0 && <p style={{ color: 'var(--color-gray-500)' }}>All active teachers are already assigned to this class.</p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setAddTeacherModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddTeacher} disabled={!selectedTeacherId}>Assign</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}