import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getStudents, getClasses, deleteStudent } from '../api-client';
import { Student, Class } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function StudentListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useNotification();

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20, total_pages: 1 });
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [classFilter, setClassFilter] = useState(searchParams.get('class_id') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadStudents();
  }, [searchParams]);

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(data);
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const loadStudents = async () => {
    setIsLoading(true);
    try {
      const page = parseInt(searchParams.get('page') || '1');
      const data = await getStudents({
        search: searchParams.get('search') || undefined,
        class_id: searchParams.get('class_id') || undefined,
        status: searchParams.get('status') || undefined,
        page,
        page_size: 20,
      });
      setStudents(data.items);
      setPagination({
        total: data.total,
        page: data.page,
        page_size: data.page_size,
        total_pages: data.total_pages,
      });
    } catch (error) {
      console.error('Failed to load students:', error);
      showToast('error', 'Failed to load students');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (search) {
      params.set('search', search);
    } else {
      params.delete('search');
    }
    params.set('page', '1');
    setSearchParams(params);
  };

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    setSearchParams(params);
    if (key === 'class_id') setClassFilter(value);
    if (key === 'status') setStatusFilter(value);
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', page.toString());
    setSearchParams(params);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await deleteStudent(id);
      showToast('success', 'Student deleted', `${name} has been removed`);
      loadStudents();
    } catch (error) {
      showToast('error', 'Failed to delete student');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Students</h1>
            <p className="page-subtitle">Manage student records and information</p>
          </div>
          <Link to="/students/new" className="btn btn-primary">
            <Plus size={18} />
            Add Student
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <form onSubmit={handleSearch} style={{ flex: 1, minWidth: '200px' }}>
              <label className="form-label">Search</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={18}
                  style={{
                    position: 'absolute',
                    left: 'var(--space-3)',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-text-muted)',
                  }}
                />
                <input
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: 'var(--space-10)' }}
                  placeholder="Search by name or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </form>

            <div style={{ minWidth: '150px' }}>
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={classFilter}
                onChange={(e) => handleFilterChange('class_id', e.target.value)}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ minWidth: '150px' }}>
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No students found</h3>
            <p className="empty-state-description">
              {search || classFilter || statusFilter
                ? 'Try adjusting your filters'
                : 'Get started by adding your first student'}
            </p>
            {!search && !classFilter && !statusFilter && (
              <Link to="/students/new" className="btn btn-primary">
                <Plus size={18} />
                Add Student
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Admission No.</th>
                    <th>Class</th>
                    <th>Section</th>
                    <th>Attendance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div className="avatar avatar-sm">
                            {student.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                              {student.name}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                              {student.parent_email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{student.admission_number}</td>
                      <td>{student.class_name}</td>
                      <td>{student.section}</td>
                      <td>
                        <span
                          style={{
                            color:
                              student.attendance_percentage >= 90
                                ? 'var(--color-success-600)'
                                : student.attendance_percentage >= 75
                                ? 'var(--color-warning-600)'
                                : 'var(--color-error-600)',
                            fontWeight: 'var(--font-weight-medium)',
                          }}
                        >
                          {student.attendance_percentage}%
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${student.status === 'active' ? 'success' : 'gray'}`}>
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/students/${student.id}`} className="btn btn-ghost btn-icon">
                            <Eye size={16} />
                          </Link>
                          <Link to={`/students/${student.id}/edit`} className="btn btn-ghost btn-icon">
                            <Edit size={16} />
                          </Link>
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => handleDelete(student.id, student.name)}
                            style={{ color: 'var(--color-error-600)' }}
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

            {/* Pagination */}
            <div className="pagination">
              <div className="pagination-info">
                Showing {(pagination.page - 1) * pagination.page_size + 1} to{' '}
                {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} students
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <button
                      key={page}
                      className={`pagination-btn ${pagination.page === page ? 'active' : ''}`}
                      onClick={() => handlePageChange(page)}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
