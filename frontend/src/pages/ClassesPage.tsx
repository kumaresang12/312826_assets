import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_classes, create_class, update_class, delete_class, get_class, list_class_students, add_student_to_class, remove_student_from_class, list_users } from '../api-client';
import type { ClassResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams, StudentResponse, UserResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ClassesPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassResponse | null>(null);
  const [classStudents, setClassStudents] = useState<StudentResponse[]>([]);
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ClassListParams>({ search: '', grade_level: '', academic_year: '' });
  const [showModal, setShowModal] = useState(false);
  const [editClass, setEditClass] = useState<ClassResponse | null>(null);
  const [form, setForm] = useState<ClassCreateRequest>({
    name: '',
    grade_level: '',
    academic_year: new Date().getFullYear().toString()
  });
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentId, setNewStudentId] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    setLoading(true);
    try {
      const res = await list_classes({ ...filters, page, page_size: 20 });
      setClasses(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeachers = async () => {
    try {
      const res = await list_users({ role: 'teacher', page_size: 100 });
      setTeachers(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadClassDetail = async (classId: string) => {
    try {
      const [cls, students] = await Promise.all([
        get_class(classId),
        list_class_students(classId, { page_size: 100 })
      ]);
      setSelectedClass(cls);
      setClassStudents(students.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  useEffect(() => { loadTeachers(); }, []);
  useEffect(() => { if (!id) loadClasses(); }, [filters, page, id]);
  useEffect(() => { if (id) loadClassDetail(id); }, [id]);

  const handleCreate = async () => {
    try {
      await create_class(form);
      setToast('Class created');
      setShowModal(false);
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editClass) return;
    try {
      const updateData: ClassUpdateRequest = { ...form };
      await update_class(editClass.id, updateData);
      setToast('Class updated');
      setShowModal(false);
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (classId: string) => {
    if (!window.confirm('Delete this class?')) return;
    try {
      await delete_class(classId);
      setToast('Class deleted');
      loadClasses();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleAddStudent = async () => {
    if (!selectedClass || !newStudentId) return;
    try {
      await add_student_to_class(selectedClass.id, newStudentId);
      setToast('Student added');
      setShowAddStudentModal(false);
      setNewStudentId('');
      loadClassDetail(selectedClass.id);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleRemoveStudent = async (studentId: string) => {
    if (!selectedClass || !window.confirm('Remove this student from class?')) return;
    try {
      await remove_student_from_class(selectedClass.id, studentId);
      setToast('Student removed');
      loadClassDetail(selectedClass.id);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (c: ClassResponse) => {
    setEditClass(c);
    setForm({
      name: c.name,
      grade_level: c.grade_level,
      section: c.section || '',
      academic_year: c.academic_year,
      teacher_id: c.teacher_id || '',
      room_number: c.room_number || '',
      capacity: c.capacity || undefined
    });
    setShowModal(true);
  };

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'section', header: 'Section', render: v => String(v || '-') },
    { key: 'teacher_name', header: 'Teacher', render: v => String(v || '-') },
    { key: 'student_count', header: 'Students' },
    { key: 'attendance_percentage_today', header: 'Attendance', render: v => v !== null ? `${Number(v).toFixed(0)}%` : '-' },
    { key: 'room_number', header: 'Room', render: v => String(v || '-') },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }}>👁️</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/attendance/bulk?class_id=${row.id}`); }}>✓</button>
        <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];

  if (id && selectedClass) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">{selectedClass.name}</h1>
            <p className="page-subtitle">{selectedClass.grade_level} • {selectedClass.academic_year}</p>
          </div>
          <div className="flex gap-1">
            <button className="btn btn-primary" onClick={() => navigate(`/attendance/bulk?class_id=${selectedClass.id}`)}>✓ Take Attendance</button>
            <button className="btn btn-secondary" onClick={() => openEditModal(selectedClass)}>✏️ Edit</button>
            <button className="btn btn-secondary" onClick={() => navigate('/classes')}>← Back</button>
          </div>
        </div>

        <div className="grid-2 mb-3">
          <div className="card">
            <div className="card-header"><h3 className="card-title">Class Info</h3></div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><span className="detail-label">Teacher</span><span className="detail-value">{selectedClass.teacher_name || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Room</span><span className="detail-value">{selectedClass.room_number || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Capacity</span><span className="detail-value">{selectedClass.capacity || '-'}</span></div>
                <div className="detail-item"><span className="detail-label">Students</span><span className="detail-value">{selectedClass.student_count}</span></div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Students ({classStudents.length})</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAddStudentModal(true)}>+ Add Student</button>
          </div>
          <div className="card-body">
            {classStudents.length === 0 ? (
              <p className="text-muted text-center">No students enrolled</p>
            ) : (
              <div className="data-table-container">
                <table className="data-table">
                  <thead>
                    <tr><th>ID</th><th>Name</th><th>Grade</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {classStudents.map(s => (
                      <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)} style={{ cursor: 'pointer' }}>
                        <td>{s.student_id_number}</td>
                        <td>{s.full_name}</td>
                        <td>{s.grade_level}</td>
                        <td>
                          <button className="btn btn-ghost btn-sm" onClick={e => { e.stopPropagation(); handleRemoveStudent(s.id); }}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {showAddStudentModal && (
          <div className="modal-overlay" onClick={() => setShowAddStudentModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Add Student to Class</h2>
                <button className="modal-close" onClick={() => setShowAddStudentModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student ID (UUID)</label>
                  <input className="form-input" value={newStudentId} onChange={e => setNewStudentId(e.target.value)} placeholder="Enter student UUID..." />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowAddStudentModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAddStudent}>Add Student</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <button className="btn btn-primary" onClick={() => { setEditClass(null); setForm({ name: '', grade_level: '', academic_year: new Date().getFullYear().toString() }); setShowModal(true); }}>+ Add Class</button>
      </div>

      <div className="filters-bar">
        <div className="filter-group" style={{ flex: 1 }}>
          <label className="filter-label">Search</label>
          <input className="search-input" placeholder="Search classes..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade</label>
          <select className="form-select" value={filters.grade_level || ''} onChange={e => setFilters({ ...filters, grade_level: e.target.value })}>
            <option value="">All Grades</option>
            {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Academic Year</label>
          <input className="form-input" value={filters.academic_year || ''} onChange={e => setFilters({ ...filters, academic_year: e.target.value })} placeholder="e.g., 2024" />
        </div>
      </div>

      <div className="card">
        <DataTable data={classes} columns={columns} keyField="id" loading={loading} emptyMessage="No classes found." />
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editClass ? 'Edit Class' : 'Add Class'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select className="form-select" value={form.grade_level} onChange={e => setForm({ ...form, grade_level: e.target.value })}>
                    <option value="">Select</option>
                    {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Section</label>
                  <input className="form-input" value={form.section || ''} onChange={e => setForm({ ...form, section: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Academic Year *</label>
                  <input className="form-input" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select className="form-select" value={form.teacher_id || ''} onChange={e => setForm({ ...form, teacher_id: e.target.value })}>
                    <option value="">Select Teacher</option>
                    {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input className="form-input" value={form.room_number || ''} onChange={e => setForm({ ...form, room_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" className="form-input" value={form.capacity || ''} onChange={e => setForm({ ...form, capacity: Number(e.target.value) || undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editClass ? handleUpdate : handleCreate}>{editClass ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}