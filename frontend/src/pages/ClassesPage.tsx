import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class, get_class, list_students_by_class, create_student, update_student, delete_student } from '../api-client';
import type { ClassResponse, ClassCreate, ClassUpdate, StudentResponse, StudentCreate, StudentUpdate, ClassListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
const currentYear = new Date().getFullYear();
const academicYears = [`${currentYear}-${currentYear + 1}`, `${currentYear - 1}-${currentYear}`];
export default function ClassesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClassListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null);
  const [classForm, setClassForm] = useState<ClassCreate>({ name: '', section: '', academic_year: academicYears[0] });
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null);
  const [studentForm, setStudentForm] = useState<StudentCreate>({ name: '', roll_number: '', class_id: '', email: null });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (id) {
      loadClassDetail(id);
    } else {
      loadClasses();
    }
  }, [id, filters]);
  const loadClasses = async () => {
    setLoading(true);
    try {
      const data = await list_classes(filters);
      setClasses(data);
      setSelectedClass(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadClassDetail = async (classId: string) => {
    setLoading(true);
    try {
      const [cls, studs] = await Promise.all([get_class(classId), list_students_by_class(classId)]);
      setSelectedClass(cls);
      setStudents(studs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreateClass = async () => {
    setSaving(true);
    try {
      const newClass = await create_class(classForm);
      setClasses([...classes, newClass]);
      setShowModal(false);
      setClassForm({ name: '', section: '', academic_year: academicYears[0] });
      showToast('Class created successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateClass = async () => {
    if (!editingClass) return;
    setSaving(true);
    try {
      const updated = await update_class(editingClass.id, classForm as ClassUpdate);
      setClasses(classes.map((c) => (c.id === updated.id ? updated : c)));
      if (selectedClass?.id === updated.id) setSelectedClass(updated);
      setShowModal(false);
      setEditingClass(null);
      showToast('Class updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteClass = async (cls: ClassResponse) => {
    if (!window.confirm(`Delete class "${cls.name} ${cls.section}"?`)) return;
    try {
      await delete_class(cls.id);
      setClasses(classes.filter((c) => c.id !== cls.id));
      showToast('Class deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEditClass = (cls: ClassResponse) => {
    setEditingClass(cls);
    setClassForm({ name: cls.name, section: cls.section, academic_year: cls.academic_year });
    setShowModal(true);
  };
  const handleCreateStudent = async () => {
    setSaving(true);
    try {
      const newStudent = await create_student({ ...studentForm, class_id: selectedClass!.id });
      setStudents([...students, newStudent]);
      setShowStudentModal(false);
      setStudentForm({ name: '', roll_number: '', class_id: '', email: null });
      showToast('Student added successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateStudent = async () => {
    if (!editingStudent) return;
    setSaving(true);
    try {
      const updated = await update_student(editingStudent.id, studentForm as StudentUpdate);
      setStudents(students.map((s) => (s.id === updated.id ? updated : s)));
      setShowStudentModal(false);
      setEditingStudent(null);
      showToast('Student updated successfully');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteStudent = async (student: StudentResponse) => {
    if (!window.confirm(`Delete student "${student.name}"?`)) return;
    try {
      await delete_student(student.id);
      setStudents(students.filter((s) => s.id !== student.id));
      showToast('Student deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openEditStudent = (student: StudentResponse) => {
    setEditingStudent(student);
    setStudentForm({ name: student.name, roll_number: student.roll_number, class_id: student.class_id, email: student.email });
    setShowStudentModal(true);
  };
  const toggleStudentActive = async (student: StudentResponse) => {
    try {
      const updated = await update_student(student.id, { is_active: !student.is_active });
      setStudents(students.map((s) => (s.id === updated.id ? updated : s)));
      showToast(`Student ${updated.is_active ? 'activated' : 'deactivated'}`);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const classColumns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'section', header: 'Section' },
    { key: 'academic_year', header: 'Academic Year' },
    { key: 'student_count', header: 'Students' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  const studentColumns: Column<StudentResponse>[] = [
    { key: 'roll_number', header: 'Roll No' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email', render: (v) => String(v || '-') },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <span className={`badge badge-clickable ${v ? 'badge-success' : 'badge-gray'}`} onClick={() => toggleStudentActive(row)}>
        {v ? 'Active' : 'Inactive'}
      </span>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (selectedClass) {
    return (
      <div>
        <button className="btn btn-secondary back-btn" onClick={() => navigate('/classes')}>← Back to Classes</button>
        <div className="card">
          <div className="detail-header">
            <h1 className="page-title">{selectedClass.name} - {selectedClass.section}</h1>
            <div className="actions">
              <button className="btn btn-secondary" onClick={() => openEditClass(selectedClass)}>Edit Class</button>
              <button className="btn btn-primary" onClick={() => navigate(`/attendance/mark/${selectedClass.id}`)}>Mark Attendance</button>
            </div>
          </div>
          <div className="detail-info">
            <div className="detail-item"><label>Academic Year</label><p>{selectedClass.academic_year}</p></div>
            <div className="detail-item"><label>Total Students</label><p>{selectedClass.student_count}</p></div>
            <div className="detail-item"><label>Created</label><p>{new Date(selectedClass.created_at).toLocaleDateString()}</p></div>
          </div>
        </div>
        <div className="card">
          <div className="page-header">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Students</h2>
            <button className="btn btn-primary" onClick={() => { setEditingStudent(null); setStudentForm({ name: '', roll_number: '', class_id: selectedClass.id, email: null }); setShowStudentModal(true); }}>+ Add Student</button>
          </div>
          {students.length === 0 ? (
            <div className="empty-state">No students in this class.<br /><button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => { setEditingStudent(null); setStudentForm({ name: '', roll_number: '', class_id: selectedClass.id, email: null }); setShowStudentModal(true); }}>Add First Student</button></div>
          ) : (
            <DataTable<StudentResponse>
              data={students}
              columns={studentColumns}
              actions={(row) => (
                <div className="actions">
                  <button className="icon-btn" onClick={() => openEditStudent(row)}>✏️</button>
                  <button className="icon-btn icon-btn-danger" onClick={() => handleDeleteStudent(row)}>🗑️</button>
                </div>
              )}
            />
          )}
        </div>
        {showStudentModal && (
          <div className="modal-overlay" onClick={() => setShowStudentModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2 className="modal-title">{editingStudent ? 'Edit Student' : 'Add Student'}</h2>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input-full" value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Roll Number *</label>
                <input className="form-input-full" value={studentForm.roll_number} onChange={(e) => setStudentForm({ ...studentForm, roll_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input-full" type="email" value={studentForm.email || ''} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value || null })} />
              </div>
              {editingStudent && (
                <div className="form-group">
                  <label className="form-label">
                    <input type="checkbox" checked={(studentForm as StudentUpdate).is_active ?? true} onChange={(e) => setStudentForm({ ...studentForm, is_active: e.target.checked } as StudentUpdate & StudentCreate)} /> Active
                  </label>
                </div>
              )}
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setShowStudentModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={editingStudent ? handleUpdateStudent : handleCreateStudent} disabled={saving || !studentForm.name || !studentForm.roll_number}>
                  {saving ? 'Saving...' : editingStudent ? 'Update' : 'Add'}
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => { setEditingClass(null); setClassForm({ name: '', section: '', academic_year: academicYears[0] }); setShowModal(true); }}>+ Add Class</button>
      </div>
      <div className="filters">
        <input className="form-input" placeholder="Search classes..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select className="form-select" value={filters.academic_year || ''} onChange={(e) => setFilters({ ...filters, academic_year: e.target.value || undefined })}>
          <option value="">All Years</option>
          {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <div className="card">
        {classes.length === 0 ? (
          <div className="empty-state">No classes found.<br /><button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => { setEditingClass(null); setClassForm({ name: '', section: '', academic_year: academicYears[0] }); setShowModal(true); }}>Create First Class</button></div>
        ) : (
          <DataTable<ClassResponse>
            data={classes}
            columns={classColumns}
            onRowClick={(row) => navigate(`/classes/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="icon-btn" onClick={() => openEditClass(row)}>✏️</button>
                <button className="icon-btn icon-btn-danger" onClick={() => handleDeleteClass(row)}>🗑️</button>
              </div>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{editingClass ? 'Edit Class' : 'Create Class'}</h2>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input-full" value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="e.g., Grade 10" />
            </div>
            <div className="form-group">
              <label className="form-label">Section *</label>
              <input className="form-input-full" value={classForm.section} onChange={(e) => setClassForm({ ...classForm, section: e.target.value })} placeholder="e.g., A" />
            </div>
            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <select className="form-select-full" value={classForm.academic_year} onChange={(e) => setClassForm({ ...classForm, academic_year: e.target.value })}>
                {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingClass ? handleUpdateClass : handleCreateClass} disabled={saving || !classForm.name || !classForm.section || !classForm.academic_year}>
                {saving ? 'Saving...' : editingClass ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}