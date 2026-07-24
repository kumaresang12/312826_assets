import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Clock, Users, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCourses, getCategories, enrollInCourse } from '../api-client';
import type { CourseSummary, CategoryWithCount, PaginationMeta } from '../types';

export default function CourseLibrary() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const search = searchParams.get('search') || '';
  const categoryId = searchParams.get('category') || '';
  const difficulty = searchParams.get('difficulty') || '';
  const duration = searchParams.get('duration') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getCourses({
        search: search || undefined,
        category_id: categoryId || undefined,
        difficulty: difficulty || undefined,
        duration_range: duration || undefined,
        page,
        per_page: 12,
      });
      setCourses(response.data);
      setPagination(response.meta || null);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, difficulty, duration, page]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };
    fetchCategories();
  }, []);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
  };

  const handleEnroll = async (courseId: string) => {
    setEnrollingId(courseId);
    try {
      await enrollInCourse(courseId);
      setCourses(courses.map(c => 
        c.id === courseId ? { ...c, is_enrolled: true, enrolled_count: c.enrolled_count + 1 } : c
      ));
    } catch (error) {
      console.error('Failed to enroll:', error);
    } finally {
      setEnrollingId(null);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Course Library</h1>
        <p className="page-subtitle">Explore and enroll in courses to develop your skills</p>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-input-container">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => updateFilter('search', e.target.value)}
          />
        </div>

        <select
          className="filter-select form-select"
          value={categoryId}
          onChange={(e) => updateFilter('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>

        <select
          className="filter-select form-select"
          value={difficulty}
          onChange={(e) => updateFilter('difficulty', e.target.value)}
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <select
          className="filter-select form-select"
          value={duration}
          onChange={(e) => updateFilter('duration', e.target.value)}
        >
          <option value="">Any Duration</option>
          <option value="<1">Under 1 hour</option>
          <option value="1-3">1-3 hours</option>
          <option value="3-5">3-5 hours</option>
          <option value=">5">Over 5 hours</option>
        </select>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <span className="loading-text">Loading courses...</span>
        </div>
      ) : courses.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">No courses found</h3>
          <p className="empty-state-description">
            Try adjusting your filters or search terms to find courses.
          </p>
        </div>
      ) : (
        <>
          {/* Course Grid */}
          <div className="course-grid">
            {courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-card-thumbnail">
                  <span 
                    className="course-card-category"
                    style={{ backgroundColor: course.category_color }}
                  >
                    {course.category_name}
                  </span>
                  <BookOpen size={48} style={{ color: 'var(--color-primary-400)' }} />
                </div>
                <div className="course-card-body">
                  <Link to={`/courses/${course.id}`}>
                    <h3 className="course-card-title">{course.title}</h3>
                  </Link>
                  <p className="course-card-instructor">by {course.instructor_name}</p>
                  
                  <div className="course-card-meta">
                    <span className="course-card-meta-item">
                      <Clock size={14} />
                      {formatDuration(course.duration_minutes)}
                    </span>
                    <span className={`difficulty-badge ${course.difficulty}`}>
                      {course.difficulty.charAt(0).toUpperCase() + course.difficulty.slice(1)}
                    </span>
                  </div>

                  <div className="course-card-footer">
                    <span className="course-card-enrolled">
                      <Users size={14} />
                      {course.enrolled_count} enrolled
                    </span>
                    {course.is_enrolled ? (
                      <Link to={`/courses/${course.id}`} className="btn btn-sm btn-success">
                        Enrolled ✓
                      </Link>
                    ) : (
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => handleEnroll(course.id)}
                        disabled={enrollingId === course.id}
                      >
                        {enrollingId === course.id ? 'Enrolling...' : 'Enroll'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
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
                  onClick={() => updateFilter('page', String(page - 1))}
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
                        onClick={() => updateFilter('page', String(p))}
                      >
                        {p}
                      </button>
                    </span>
                  ))}
                <button
                  className="pagination-btn"
                  disabled={page === pagination.total_pages}
                  onClick={() => updateFilter('page', String(page + 1))}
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
