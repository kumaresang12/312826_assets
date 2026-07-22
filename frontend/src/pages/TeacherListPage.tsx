import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Eye, Edit, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { getTeachers, deleteTeacher } from '../api-client';
import { Teacher } from '../types';
import { useNotification } from '../context/NotificationContext';

export default function TeacherListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useNotification();

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20, total_pages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');

  useEffect(() => {
    loadTeachers();
  }, [searchParams]);

  const loadTeachers = async () => {
    setIsLoading(true);
    try {
      const page = parseInt(searchParams.get('page') || '1');
      const data = await getTeachers({
        search: searchParams.get('search') || undefined,
        page,
        page_size: 20,
      });
      setTeachers(data.items);
      setPagination({
        total: data.total,
        page: data.page,
        page_size: data.page_size,
        total_pages: data.total_pages,
      });
    } catch (error) {
      console.error('Failed to load teachers:', error);
      showToast('error', 'Failed to load teachers');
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

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', page.toString());
    setSearchParams(params);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await deleteTeacher(id);
      showToast('success', 'Teacher deleted', `${name} has been removed`);
      loadTeachers();
    } catch (error) {
      showToast('error', 'Failed to delete teacher');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Teachers</h1>
            <p className="page-subtitle">Manage teacher records and assignments</p>
          </div>
          <Link to="/teachers/new" className="btn btn-primary">
            <Plus size={18} />
            Add Teacher
          </Link>
        </div>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-body">
          <form onSubmit={handleSearch} style={{ maxWidth: '400px' }}>
            <label className="form-label">Search</label>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <div style={{ position: 'relative', flex: 1 }}>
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
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Search
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {isLoading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : teachers.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state-title">No teachers found</h3>
            <p className="empty-state-description">
              {search ? 'Try adjusting your search' : 'Get started by adding your first teacher'}
            </p>
            {!search && (
              <Link to="/teachers/new" className="btn btn-primary">
                <Plus size={18} />
                Add Teacher
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Department</th>
                    <th>Classes</th>
                    <th>Subjects</th>
                    <th>Submission Rate</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher) => (
                    <tr key={teacher.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                          <div className="avatar avatar-sm">
                            {teacher.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                              {teacher.name}
                              {teacher.is_class_teacher && (
                                <span className="badge badge-info" style={{ marginLeft: 'var(--space-2)' }}>
                                  Class Teacher
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                              {teacher.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{teacher.department}</td>
                      <td>{teacher.assigned_classes.length}</td>
                      <td>{teacher.assigned_subjects.length}</td>
                      <td>
                        <span
                          style={{
                            color:
                              teacher.submission_percentage >= 90
                                ? 'var(--color-success-600)'
                                : teacher.submission_percentage >= 75
                                ? 'var(--color-warning-600)'
                                : 'var(--color-error-600)',
                            fontWeight: 'var(--font-weight-medium)',
                          }}
                        >
                          {teacher.submission_percentage}%
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/teachers/${teacher.id}`} className="btn btn-ghost btn-icon">
                            <Eye size={16} />
                          </Link>
                          <Link to={`/teachers/${teacher.id}/edit`} className="btn btn-ghost btn-icon">
                            <Edit size={16} />
                          </Link>
                          <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => handleDelete(teacher.id, teacher.name)}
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
                {Math.min(pagination.page * pagination.page_size, pagination.total)} of {pagination.total} teachers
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
