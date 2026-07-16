import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_courses, get_course, create_enrollment } from '../api-client'
import type { CourseResponse, CourseListParams, CourseListResponse } from '../types'
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS } from '../types'

function CoursesPage() {
  const { id } = useParams<{ id: string }>()
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [selectedCourse, setSelectedCourse] = useState<CourseResponse | null>(null)
  const [filters, setFilters] = useState<CourseListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (id) {
      loadCourseDetail()
    } else {
      loadCourses()
    }
  }, [id, filters])

  const loadCourses = async () => {
    setLoading(true)
    try {
      const response: CourseListResponse = await get_courses(filters)
      setCourses(response.courses)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCourseDetail = async () => {
    if (!id) return
    
    setLoading(true)
    try {
      const course = await get_course(id)
      setSelectedCourse(course)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEnroll = async (courseId: string) => {
    setEnrolling(courseId)
    try {
      await create_enrollment({ course_id: courseId })
      setToast('Successfully enrolled in course!')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setEnrolling(null)
    }
  }

  const getCategoryBadge = (category: string) => {
    const badges = {
      programming: 'badge-blue',
      design: 'badge-purple',
      business: 'badge-orange',
      science: 'badge-teal',
      language: 'badge-pink',
    }
    return badges[category as keyof typeof badges] || 'badge-gray'
  }

  const getLevelBadge = (level: string) => {
    const badges = {
      beginner: 'badge-green',
      intermediate: 'badge-yellow',
      advanced: 'badge-red',
    }
    return badges[level as keyof typeof badges] || 'badge-gray'
  }

  const renderStars = (rating: number) => {
    const stars = []
    const fullStars = Math.floor(rating)
    const hasHalfStar = rating % 1 >= 0.5
    
    for (let i = 0; i < fullStars; i++) {
      stars.push('⭐')
    }
    if (hasHalfStar) {
      stars.push('⭐')
    }
    
    return stars.join('') + ` (${rating.toFixed(1)})`
  }

  if (selectedCourse) {
    return (
      <div className="container">
        {toast && (
          <div className={`toast ${toast.includes('Successfully') ? 'toast-success' : 'toast-error'}`}>
            {toast}
            <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-md)', background: 'none', border: 'none' }}>×</button>
          </div>
        )}

        <div style={{ marginBottom: 'var(--spacing-lg)' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/courses')}>
            ← Back to Courses
          </button>
        </div>

        <div className="card">
          <div className="course-header">
            <div>
              <h1 className="course-title">{selectedCourse.title}</h1>
              <p className="course-instructor">by {selectedCourse.instructor_name}</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => handleEnroll(selectedCourse.id)}
              disabled={enrolling === selectedCourse.id}
            >
              {enrolling === selectedCourse.id ? <span className="loading-spinner" /> : 'Enroll Now'}
            </button>
          </div>

          <div className="course-meta">
            <span className={`badge ${getCategoryBadge(selectedCourse.category)}`}>
              {selectedCourse.category}
            </span>
            <span className={`badge ${getLevelBadge(selectedCourse.level)}`}>
              {selectedCourse.level}
            </span>
            <span className="badge badge-gray">
              {selectedCourse.duration_weeks} weeks
            </span>
            <span className="badge badge-gray">
              {selectedCourse.enrollment_count} enrolled
            </span>
            <span className="badge badge-gray">
              {renderStars(selectedCourse.rating)}
            </span>
          </div>

          <div className="course-description">
            <h3 style={{ marginBottom: 'var(--spacing-md)' }}>About this course</h3>
            <p>{selectedCourse.description}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      {toast && (
        <div className={`toast ${toast.includes('Successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-md)', background: 'none', border: 'none' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search courses..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value as any, page: 1 })}
          >
            <option value="">All Categories</option>
            {COURSE_CATEGORY_OPTIONS.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Level</label>
          <select
            className="select"
            value={filters.level || ''}
            onChange={(e) => setFilters({ ...filters, level: e.target.value as any, page: 1 })}
          >
            <option value="">All Levels</option>
            {COURSE_LEVEL_OPTIONS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--spacing-xl)' }}>
          <div className="loading-spinner" />
        </div>
      ) : courses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">No courses found</div>
          <p>Try adjusting your search criteria</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
            <h2>Available Courses ({total})</h2>
          </div>

          <div className="course-grid">
            {courses.map((course) => (
              <div key={course.id} className="course-card">
                <div className="course-header">
                  <div>
                    <h3 className="course-title">{course.title}</h3>
                    <p className="course-instructor">by {course.instructor_name}</p>
                  </div>
                </div>

                <p className="course-description">
                  {course.description.length > 120 
                    ? course.description.substring(0, 120) + '...'
                    : course.description
                  }
                </p>

                <div className="course-meta">
                  <span className={`badge ${getCategoryBadge(course.category)}`}>
                    {course.category}
                  </span>
                  <span className={`badge ${getLevelBadge(course.level)}`}>
                    {course.level}
                  </span>
                  <span className="badge badge-gray">
                    {course.duration_weeks}w
                  </span>
                  <span className="badge badge-gray">
                    {renderStars(course.rating)}
                  </span>
                </div>

                <div className="course-actions">
                  <button 
                    className="btn btn-secondary"
                    onClick={() => navigate(`/courses/${course.id}`)}
                  >
                    View Details
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => handleEnroll(course.id)}
                    disabled={enrolling === course.id}
                  >
                    {enrolling === course.id ? <span className="loading-spinner" /> : 'Enroll'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {total > filters.page_size! && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-xl)' }}>
              <button
                className="btn btn-secondary"
                disabled={filters.page === 1}
                onClick={() => setFilters({ ...filters, page: filters.page! - 1 })}
              >
                Previous
              </button>
              <span style={{ padding: 'var(--spacing-sm) var(--spacing-md)' }}>
                Page {filters.page} of {Math.ceil(total / filters.page_size!)}
              </span>
              <button
                className="btn btn-secondary"
                disabled={filters.page! * filters.page_size! >= total}
                onClick={() => setFilters({ ...filters, page: filters.page! + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default CoursesPage