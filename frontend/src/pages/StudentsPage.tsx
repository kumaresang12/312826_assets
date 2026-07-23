import { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Edit2, Trash2, UserX } from 'lucide-react';
import { getStudents, getClasses, createStudent, updateStudent, deleteStudent } from '../api-client';
import { Modal } from '../components/Modal';
import { Pagination } from '../components/Pagination';
import type { Student, Class, StudentCreate, StudentUpdate } from '../types';

export function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentCreate>({
    student_id: '',
    first_name: '',
    last_name: '',
    email: '',
    class_id: '',
    parent_phone: '',
    parent_email: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getStudents({
        class_id: selectedClassFilter || undefined,
        search: search || undefined,
        is_active: true,
        page: currentPage,
        page_size: pageSize,
      });
      setStudents(response.items);
      setTotalItems(response.total);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedClassFilter, search, currentPage]);

  const fetchClasses = async () => {
    try {
      const classesData = await getClasses(true);
      setClasses(classesData);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedClassFilter]);

  const handleOpenModal = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({
        student_id: student.student_id,
        first_name: student.first_name,
        last_name: student.last_name,
        email: student.email || '',
        class_id: student.class_id || '',
        parent_phone: student.parent_phone || '',
        parent_email: student.parent_email || '',
      });
    } else {
      setEditingStudent(null);
      setFormData({
        student_id: '',
        first_name: '',
        last_name: '',
        email: '',
        class_id: '',
        parent_phone: '',
        parent_email: '',
      });
    }
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingStudent) {
        const updateData: StudentUpdate = {
          student_id: formData.student_id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email || undefined,
          class_id: formData.class_id || undefined,
          parent_phone: formData.parent_phone || undefined,
          parent_email: formData.parent_email || undefined,
        };
        await updateStudent(editingStudent.id, updateData);
      } else {
        await createStudent(formData);
      }
      handleCloseModal();
      fetchStudents();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student: Student) => {
    if (!confirm(`Are you sure you want to delete ${student.first_name} ${student.last_name}?`)) {
      return;
    }

    try {
      await deleteStudent(student.id);
      fetchStudents();
    } catch (error) {
      console.error('Failed to delete student:', error);
    }
  };

  const getClassName = (classId: string | null) => {
    if (!classId) return '-';
    const cls = classes.find((c) => c.id === classId);
    return cls ? cls.name : '-';
  };

  return (
    <div>
      {/* Search and Filter Bar */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <Search className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search students by name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <select
            className="filter-select"
            value={selectedClassFilter}
            onChange={(e) => setSelectedClassFilter(e.target.value)}
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => handleOpenModal()}>
            <Plus size={16} />
            Add Student
          </button>
        </div>
      </div>

      {/* Students Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Class</th>
                <th>Parent Contact</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center">
                    Loading...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <UserX className="empty-state-icon" />
                      <h3 className="empty-state-title">No students found</h3>
                      <p className="empty-state-description">
                        {search || selectedClassFilter
                          ? 'Try adjusting your search or filter criteria.'
                          : 'Get started by adding your first student.'}
                      </p>
                      {!search && !selectedClassFilter && (
                        <button className="btn btn-primary" onClick={() => handleOpenModal()}>
                          <Plus size={16} />
                          Add Student
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id}>
                    <td className="font-medium">{student.student_id}</td>
                    <td>
                      {student.first_name} {student.last_name}
                    </td>
                    <td>{student.email || '-'}</td>
                    <td>
                      <span className="badge badge-info">{getClassName(student.class_id)}</span>
                    </td>
                    <td>{student.parent_phone || student.parent_email || '-'}</td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenModal(student)}
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleDelete(student)}
                          title="Delete"
                          style={{ color: 'var(--color-error-600)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingStudent ? 'Edit Student' : 'Add New Student'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={handleCloseModal}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          {formError && <div className="alert alert-error">{formError}</div>}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="student_id">
                Student ID *
              </label>
              <input
                type="text"
                id="student_id"
                className="form-input"
                value={formData.student_id}
                onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="class_id">
                Class
              </label>
              <select
                id="class_id"
                className="form-select"
                value={formData.class_id}
                onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
              >
                <option value="">Select Class</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="first_name">
                First Name *
              </label>
              <input
                type="text"
                id="first_name"
                className="form-input"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="last_name">
                Last Name *
              </label>
              <input
                type="text"
                id="last_name"
                className="form-input"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="email">
              Student Email
            </label>
            <input
              type="email"
              id="email"
              className="form-input"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="student@school.com"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="parent_phone">
                Parent Phone
              </label>
              <input
                type="tel"
                id="parent_phone"
                className="form-input"
                value={formData.parent_phone}
                onChange={(e) => setFormData({ ...formData, parent_phone: e.target.value })}
                placeholder="555-0100"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="parent_email">
                Parent Email
              </label>
              <input
                type="email"
                id="parent_email"
                className="form-input"
                value={formData.parent_email}
                onChange={(e) => setFormData({ ...formData, parent_email: e.target.value })}
                placeholder="parent@email.com"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
