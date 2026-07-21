import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Plus,
  Edit2,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  Check,
  Users,
  ChevronLeft
} from 'lucide-react';
import { 
  getClasses, 
  getClass,
  createClass, 
  updateClass, 
  deleteClass,
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  importStudentsCSV
} from '../api-client';
import type { 
  ClassWithStats, 
  ClassCreate,
  Student,
  StudentCreate,
  CSVImportResult
} from '../types';

type ModalType = 'class' | 'student' | 'csv' | 'deleteClass' | 'deleteStudent' | null;

export default function ClassManagement() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [classes, setClasses] = useState<ClassWithStats[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassWithStats | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [modal, setModal] = useState<ModalType>(null);
  const [editingClass, setEditingClass] = useState<ClassWithStats | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassWithStats | Student | null>(null);
  
  const [classForm, setClassForm] = useState<ClassCreate>({
    name: '',
    subject: '',
    schedule: '',
  });
  
  const [studentForm, setStudentForm] = useState<StudentCreate>({
    first_name: '',
    last_name: '',
    student_id: '',
  });

  const [csvResult, setCsvResult] = useState<CSVImportResult | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classId) {
      loadClassDetails(classId);
    } else {
      setSelectedClass(null);
      setStudents([]);
    }
  }, [classId]);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const data = await getClasses();
      setClasses(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const loadClassDetails = async (id: string) => {
    try {
      setLoading(true);
      const [classData, studentsData] = await Promise.all([
        getClass(id),
        getStudents(id),
      ]);
      setSelectedClass(classData);
      setStudents(studentsData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load class details');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async () => {
    if (!classForm.name.trim()) {
      setError('Class name is required');
      return;
    }

    try {
      setLoading(true);
      await createClass(classForm);
      await loadClasses();
      setModal(null);
      resetClassForm();
      setSuccess('Class created successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create class');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClass = async () => {
    if (!editingClass || !classForm.name.trim()) {
      setError('Class name is required');
      return;
    }

    try {
      setLoading(true);
      await updateClass(editingClass.id, classForm);
      await loadClasses();
      if (selectedClass?.id === editingClass.id) {
        await loadClassDetails(editingClass.id);
      }
      setModal(null);
      resetClassForm();
      setEditingClass(null);
      setSuccess('Class updated successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update class');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async () => {
    if (!deleteTarget || !('teacher_id' in deleteTarget)) return;

    try {
      setLoading(true);
      await deleteClass(deleteTarget.id);
      await loadClasses();
      if (selectedClass?.id === deleteTarget.id) {
        navigate('/classes');
      }
      setModal(null);
      setDeleteTarget(null);
      setSuccess('Class archived successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive class');
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async () => {
    if (!selectedClass) return;
    if (!studentForm.first_name.trim() || !studentForm.last_name.trim()) {
      setError('First name and last name are required');
      return;
    }

    try {
      setLoading(true);
      await addStudent(selectedClass.id, studentForm);
      await loadClassDetails(selectedClass.id);
      await loadClasses();
      setModal(null);
      resetStudentForm();
      setSuccess('Student added successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add student');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStudent = async () => {
    if (!editingStudent) return;
    if (!studentForm.first_name.trim() || !studentForm.last_name.trim()) {
      setError('First name and last name are required');
      return;
    }

    try {
      setLoading(true);
      await updateStudent(editingStudent.id, studentForm);
      if (selectedClass) {
        await loadClassDetails(selectedClass.id);
      }
      setModal(null);
      resetStudentForm();
      setEditingStudent(null);
      setSuccess('Student updated successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update student');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget || 'teacher_id' in deleteTarget) return;

    try {
      setLoading(true);
      await deleteStudent(deleteTarget.id);
      if (selectedClass) {
        await loadClassDetails(selectedClass.id);
        await loadClasses();
      }
      setModal(null);
      setDeleteTarget(null);
      setSuccess('Student removed successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove student');
    } finally {
      setLoading(false);
    }
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !selectedClass) return;

    const file = e.target.files[0];
    
    try {
      setUploading(true);
      setError(null);
      const result = await importStudentsCSV(selectedClass.id, file);
      setCsvResult(result);
      setModal('csv');
      await loadClassDetails(selectedClass.id);
      await loadClasses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import CSV');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const resetClassForm = () => {
    setClassForm({ name: '', subject: '', schedule: '' });
  };

  const resetStudentForm = () => {
    setStudentForm({ first_name: '', last_name: '', student_id: '' });
  };

  const openEditClass = (cls: ClassWithStats) => {
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      subject: cls.subject || '',
      schedule: cls.schedule || '',
    });
    setModal('class');
  };

  const openEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentForm({
      first_name: student.first_name,
      last_name: student.last_name,
      student_id: student.student_id || '',
    });
    setModal('student');
  };

  const openDeleteClass = (cls: ClassWithStats) => {
    setDeleteTarget(cls);
    setModal('deleteClass');
  };

  const openDeleteStudent = (student: Student) => {
    setDeleteTarget(student);
    setModal('deleteStudent');
  };

  const closeModal = () => {
    setModal(null);
    setEditingClass(null);
    setEditingStudent(null);
    setDeleteTarget(null);
    setCsvResult(null);
    resetClassForm();
    resetStudentForm();
  };

  // Class List View
  if (!classId) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Manage Classes</h1>
            <p className="page-subtitle">Create and manage your class rosters</p>
          </div>
          <div className="page-header-right">
            <button 
              className="btn btn-primary"
              onClick={() => {
                resetClassForm();
                setEditingClass(null);
                setModal('class');
              }}
            >
              <Plus size={16} />
              Create Class
            </button>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="alert alert-danger">
              <AlertTriangle size={20} />
              <div>{error}</div>
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              <Check size={20} />
              <div>{success}</div>
            </div>
          )}

          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <span className="loading-text">Loading classes...</span>
            </div>
          ) : classes.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <Users className="empty-state-icon" />
                <h3 className="empty-state-title">No classes yet</h3>
                <p className="empty-state-description">
                  Create your first class to start tracking attendance.
                </p>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    resetClassForm();
                    setModal('class');
                  }}
                >
                  <Plus size={16} />
                  Create Class
                </button>
              </div>
            </div>
          ) : (
            <div className="class-grid">
              {classes.map(cls => (
                <div key={cls.id} className="class-card">
                  <div className="class-card-header">
                    <h3 className="class-card-title">{cls.name}</h3>
                    {cls.subject && (
                      <p className="class-card-subtitle">{cls.subject}</p>
                    )}
                  </div>
                  <div className="class-card-body">
                    <div className="class-card-stats">
                      <div className="class-card-stat">
                        <div className="class-card-stat-value">{cls.student_count}</div>
                        <div className="class-card-stat-label">Students</div>
                      </div>
                      {cls.schedule && (
                        <div className="class-card-stat">
                          <div className="class-card-stat-value" style={{ fontSize: 'var(--font-size-sm)' }}>
                            {cls.schedule}
                          </div>
                          <div className="class-card-stat-label">Schedule</div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="class-card-footer">
                    <Link to={`/classes/${cls.id}`} className="btn btn-primary btn-sm">
                      Manage Students
                    </Link>
                    <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                      <button 
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => openEditClass(cls)}
                        title="Edit class"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => openDeleteClass(cls)}
                        title="Archive class"
                        style={{ color: 'var(--color-danger)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Class Modal */}
        {modal === 'class' && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">
                  {editingClass ? 'Edit Class' : 'Create Class'}
                </h3>
                <button className="modal-close" onClick={closeModal}>
                  <X size={20} />
                </button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Class Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={classForm.name}
                    onChange={e => setClassForm({ ...classForm, name: e.target.value })}
                    placeholder="e.g., Math 101"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    type="text"
                    className="form-input"
                    value={classForm.subject || ''}
                    onChange={e => setClassForm({ ...classForm, subject: e.target.value })}
                    placeholder="e.g., Mathematics"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Schedule</label>
                  <input
                    type="text"
                    className="form-input"
                    value={classForm.schedule || ''}
                    onChange={e => setClassForm({ ...classForm, schedule: e.target.value })}
                    placeholder="e.g., MWF 9:00 AM"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button 
                  className="btn btn-primary"
                  onClick={editingClass ? handleUpdateClass : handleCreateClass}
                  disabled={loading}
                >
                  {loading ? 'Saving...' : (editingClass ? 'Update' : 'Create')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Class Modal */}
        {modal === 'deleteClass' && deleteTarget && 'teacher_id' in deleteTarget && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Archive Class</h3>
                <button className="modal-close" onClick={closeModal}>
                  <X size={20} />
                </button>
              </div>
              <div className="modal-body">
                <p>
                  Are you sure you want to archive <strong>{deleteTarget.name}</strong>?
                </p>
                <p style={{ 
                  marginTop: 'var(--spacing-3)',
                  color: 'var(--text-secondary)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  This will hide the class from your list but preserve all attendance data.
                </p>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button 
                  className="btn btn-danger"
                  onClick={handleDeleteClass}
                  disabled={loading}
                >
                  {loading ? 'Archiving...' : 'Archive Class'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Class Detail View (Student Management)
  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <Link 
            to="/classes" 
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 'var(--spacing-2)' }}
          >
            <ChevronLeft size={16} />
            Back to Classes
          </Link>
          <h1 className="page-title">{selectedClass?.name || 'Loading...'}</h1>
          <p className="page-subtitle">
            {selectedClass?.subject && `${selectedClass.subject} • `}
            {students.length} students
          </p>
        </div>
        <div className="page-header-right">
          <input
            type="file"
            ref={fileInputRef}
            accept=".csv"
            onChange={handleCSVUpload}
            style={{ display: 'none' }}
          />
          <button 
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload size={16} />
            {uploading ? 'Uploading...' : 'Import CSV'}
          </button>
          <button 
            className="btn btn-primary"
            onClick={() => {
              resetStudentForm();
              setEditingStudent(null);
              setModal('student');
            }}
          >
            <Plus size={16} />
            Add Student
          </button>
        </div>
      </header>

      <div className="page-content">
        {error && (
          <div className="alert alert-danger">
            <AlertTriangle size={20} />
            <div>{error}</div>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <Check size={20} />
            <div>{success}</div>
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span className="loading-text">Loading students...</span>
          </div>
        ) : (
          <div className="card">
            {students.length === 0 ? (
              <div className="empty-state">
                <Users className="empty-state-icon" />
                <h3 className="empty-state-title">No students yet</h3>
                <p className="empty-state-description">
                  Add students manually or import from a CSV file.
                </p>
                <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center' }}>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={16} />
                    Import CSV
                  </button>
                  <button 
                    className="btn btn-primary"
                    onClick={() => {
                      resetStudentForm();
                      setModal('student');
                    }}
                  >
                    <Plus size={16} />
                    Add Student
                  </button>
                </div>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Student ID</th>
                      <th style={{ width: '120px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(student => (
                      <tr key={student.id}>
                        <td>
                          <Link 
                            to={`/students/${student.id}`}
                            style={{ 
                              fontWeight: 'var(--font-weight-medium)',
                              color: 'var(--color-primary-600)'
                            }}
                          >
                            {student.last_name}, {student.first_name}
                          </Link>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {student.student_id || '—'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                            <button 
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => openEditStudent(student)}
                              title="Edit student"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button 
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => openDeleteStudent(student)}
                              title="Remove student"
                              style={{ color: 'var(--color-danger)' }}
                            >
                              <Trash2 size={16} />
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
        )}
      </div>

      {/* Student Modal */}
      {modal === 'student' && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={studentForm.first_name}
                  onChange={e => setStudentForm({ ...studentForm, first_name: e.target.value })}
                  placeholder="e.g., John"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={studentForm.last_name}
                  onChange={e => setStudentForm({ ...studentForm, last_name: e.target.value })}
                  placeholder="e.g., Smith"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Student ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={studentForm.student_id || ''}
                  onChange={e => setStudentForm({ ...studentForm, student_id: e.target.value })}
                  placeholder="e.g., STU001"
                />
                <span className="form-hint">Optional school-assigned ID</span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={editingStudent ? handleUpdateStudent : handleAddStudent}
                disabled={loading}
              >
                {loading ? 'Saving...' : (editingStudent ? 'Update' : 'Add')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Modal */}
      {modal === 'deleteStudent' && deleteTarget && !('teacher_id' in deleteTarget) && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Remove Student</h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>
                Are you sure you want to remove <strong>{deleteTarget.first_name} {deleteTarget.last_name}</strong>?
              </p>
              <p style={{ 
                marginTop: 'var(--spacing-3)',
                color: 'var(--text-secondary)',
                fontSize: 'var(--font-size-sm)'
              }}>
                This will preserve their attendance history in reports.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              <button 
                className="btn btn-danger"
                onClick={handleDeleteStudent}
                disabled={loading}
              >
                {loading ? 'Removing...' : 'Remove Student'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Result Modal */}
      {modal === 'csv' && csvResult && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Import Results</h3>
              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div className={`alert ${csvResult.success ? 'alert-success' : 'alert-warning'}`}>
                {csvResult.success ? <Check size={20} /> : <AlertTriangle size={20} />}
                <div>
                  <strong>{csvResult.imported} students imported</strong>
                  {!csvResult.success && csvResult.errors.length > 0 && (
                    <span> with {csvResult.errors.length} errors</span>
                  )}
                </div>
              </div>
              
              {csvResult.errors.length > 0 && (
                <div style={{ marginTop: 'var(--spacing-4)' }}>
                  <h4 style={{ 
                    fontSize: 'var(--font-size-sm)', 
                    fontWeight: 'var(--font-weight-semibold)',
                    marginBottom: 'var(--spacing-2)'
                  }}>
                    Errors:
                  </h4>
                  <ul style={{ 
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-danger)',
                    paddingLeft: 'var(--spacing-5)'
                  }}>
                    {csvResult.errors.map((error, i) => (
                      <li key={i}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {csvResult.warnings.length > 0 && (
                <div style={{ marginTop: 'var(--spacing-4)' }}>
                  <h4 style={{ 
                    fontSize: 'var(--font-size-sm)', 
                    fontWeight: 'var(--font-weight-semibold)',
                    marginBottom: 'var(--spacing-2)'
                  }}>
                    Warnings:
                  </h4>
                  <ul style={{ 
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--color-warning-dark)',
                    paddingLeft: 'var(--spacing-5)'
                  }}>
                    {csvResult.warnings.map((warning, i) => (
                      <li key={i}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-primary" onClick={closeModal}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
