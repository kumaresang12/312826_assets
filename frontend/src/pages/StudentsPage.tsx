import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client';
import type { Student, CreateStudentRequest, UpdateStudentRequest, StudentListParams, Class } from '../types';

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<StudentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [createForm, setCreateForm] = useState<CreateStudentRequest>({
    first_name: '',
    last_name: '',
    class_id: ''
  });
  const [editForm, setEditForm] = useState<UpdateStudentRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadStudents = async (params: StudentListParams = {}) => {
    setLoading(true);
    try {
      const response = await get_students(params);
      setStudents(response.students);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadStudents(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
  }, []);

  const handleSearch = (search: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newStudent = await create_student(createForm);
      setStudents(prev => [newStudent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        class_id: ''
      });
      setToast('Student created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm);
      setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s));
      setEditingStudent(null);
      setEditForm({});
      setToast('Student updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (student: Student) => {
    if (!window.confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) return;
    try {
      await delete_student(student.id);
      setStudents(prev => prev.filter(s => s.id !== student.id));
      setToast('Student deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      class_id: student.class_id,
      date_of_birth: student.date_of_birth || '',
      parent_email: student.parent_email || '',
      parent_phone: student.parent_phone || ''
    });
  };

  const grades = Array.from(new Set(classes.map(c => c.grade))).sort();

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Number' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'class_name', header: 'Class' },
    { key: 'grade', header: 'Grade' },
    { key: 'parent_email', header: 'Parent Email', render: (value) => value || '-' },
    { key: 'parent_phone', header: 'Parent Phone', render: (value) => value || '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-description">Manage student enrollment</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Management</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Student
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select
                className="select"
                value={filters.class_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value || undefined }))}
              >
                <option value="">All Classes</option>
                {classes.map(classItem => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name} ({classItem.grade})
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Grade</label>
              <select
                className="select"
                value={filters.grade || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, grade: e.target.value || undefined }))}
              >
                <option value="">All Grades</option>
                {grades.map(grade => (
                  <option key={grade} value={grade}>{grade}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search students..."
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <button
                className="btn btn-secondary"
                onClick={() => loadStudents(filters)}
                style={{ marginTop: '1.5rem' }}
              >
                🔄
              </button>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading students...</div>
          ) : (
            <DataTable
              data={students}
              columns={columns}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Student</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate} className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Class</label>
                <select
                  className="form-input"
                  value={createForm.class_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, class_id: e.target.value }))}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(classItem => (
                    <option key={classItem.id} value={classItem.id}>
                      {classItem.name} ({classItem.grade})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date_of_birth || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.parent_email || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, parent_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.parent_phone || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, parent_phone: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingStudent && (
        <div className="modal-overlay" onClick={() => setEditingStudent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setEditingStudent(null)}>×</button>
            </div>
            <form onSubmit={handleEdit} className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class</label>
                <select
                  className="form-input"
                  value={editForm.class_id || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, class_id: e.target.value }))}
                >
                  <option value="">Select Class</option>
                  {classes.map(classItem => (
                    <option key={classItem.id} value={classItem.id}>
                      {classItem.name} ({classItem.grade})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.parent_email || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, parent_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.parent_phone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, parent_phone: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}