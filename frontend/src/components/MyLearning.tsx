import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Clock, AlertTriangle, ChevronLeft, ChevronRight, PlayCircle } from 'lucide-react';
import { getMyLearning } from '../api-client';
import type { EnrollmentWithCourse, PaginationMeta } from '../types';

export default function MyLearning() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [enrollments, setEnrollments] = useState<EnrollmentWithCourse[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const status = searchParams.get('status') || 'all';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getMyLearning({
        status: status !== 'all' ? status : undefined,
        page,
        per_page: 12,
      });
      setEnrollments(response.data);
      setPagination(response.meta || null);
    } catch (error) {
      console.error('Failed to fetch enrollments:', error);
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const setFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set(key, value);
    if (key === 'status') {
      newParams.set('page', '1');
    }
    setSearchParams(newParams);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getOverdueDays = (dueDate: string | null) => {
    if (!dueDate) return 0;
    const today = new Date();
    const due = new Date(dueDate);
    const diff = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const statusTabs = [
    { value: 'all', label: 'All Courses' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'not_started', label: 'Not Started' },
    { value: 'overdue', label: 'Overdue' },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Learning</h1>
        <p className="page-subtitle">Track your enrolled courses and learning progress</p>
      </div>

      {/* Status Tabs */}
      <div className="filter-tabs">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            className={`filter-tab ${status === tab.value ? 'active' : ''}`}
            onClick={() => setFilter('status', tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span className="loading-text">Loading your courses...</span>
        </div>
      ) : enrollments.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">No courses found</h3>
          <p className="empty-state-description">
            {status === 'all'
              ? "You haven't enrolled in any courses yet. Browse our course library to get started."
              : `You don't have any ${status.replace('_', ' ')} courses.`
            }
          </p>
          <Link to="/courses" className="btn btn-primary">Browse Courses</Link>
        </div>
      ) : (
        <>
          {/* Course Grid */}
          <div className="course-grid">
            {enrollments.map((enrollment) => {
              const isOverdue = enrollment.status === 'overdue';
              const overdueDays = getOverdueDays(enrollment.due_date);

              return (
                <div key={enrollment.id} className={`learning-card ${isOverdue ? 'overdue' : ''}`}>
                  <div className="learning-card-header">
                    <div className="learning-card-thumbnail">
                      <PlayCircle size={32} style={{ color: 'var(--color-primary-400)' }} />
                    </div>
                    <div className="learning-card-content">
                      <span 
                        className="learning-card-category"
                        style={{ color: enrollment.course_category_color }}
                      >
                        {enrollment.course_category}
                      </span>
                      <h3 className="learning-card-title">
                        <Link to={`/courses/${enrollment.course_id}`}>{enrollment.course_title}</Link>
                      </h3>
                      <div className="learning-card-progress">
                        <div className="progress-text">
                          {enrollment.progress_percent}% complete ({enrollment.completed_lessons}/{enrollment.total_lessons} lessons)
                        </div>
                        <div className="progress-bar">
                          <div 
                            className={`progress-bar-fill ${
                              enrollment.progress_percent === 100 ? 'success' : 
                              isOverdue ? 'error' : ''
                            }`}
                            style={{ width: `${enrollment.progress_percent}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="learning-card-footer">
                    <div className={`learning-card-due ${isOverdue ? 'overdue' : ''}`}>
                      {enrollment.due_date ? (
                        isOverdue ? (
                          <>
                            <AlertTriangle size={14} style={{ marginRight: '4px' }} />
                            {overdueDays} days overdue
                          </>
                        ) : (
                          <>
                            <Clock size={14} style={{ marginRight: '4px' }} />
                            Due {formatDate(enrollment.due_date)}
                          </>
                        )
                      ) : (
                        <>
                          <Clock size={14} style={{ marginRight: '4px' }} />
                          {formatDuration(enrollment.course_duration)}
                        </>
                      )}
                    </div>
                    {enrollment.status === 'completed' ? (
                      <span className="badge badge-success">Completed</span>
                    ) : (
                      <Link to={`/courses/${enrollment.course_id}`} className="btn btn-sm btn-primary">
                        {enrollment.status === 'not_started' ? 'Start' : 'Continue'}
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination && pagination.total_pages > 1 && (
            <div className="pagination">
              <span className="pagination-info">
                Showing {(page - 1) * 12 + 1}-{Math.min(page * 12, pagination.total)} of {pagination.total} courses
              </span>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={page === 1}
                  onClick={() => setFilter('page', String(page - 1))}
                >
                  <ChevronLeft size={18} />
                </button>
                {Array.from({ length: pagination.total_pages }, (_, i) => i + 1)
                  .filter(p => p === 1 || p === pagination.total_pages || Math.abs(p - page) <= 1)
                  .map((p, i, arr) => (
                    <span key={p}>
                      {i > 0 && arr[i - 1] !== p - 1 && <span style={{ padding: '0 4px' }}>...</span>}
                      <button
                        className={`pagination-btn ${p === page ? 'active' : ''}`}
                        onClick={() => setFilter('page', String(p))}
                      >
                        {p}
                      </button>
                    </span>
                  ))}
                <button
                  className="pagination-btn"
                  disabled={page === pagination.total_pages}
                  onClick={() => setFilter('page', String(page + 1))}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
