import { useState, useEffect } from 'react'
import { get_faculty_enrollments, review_enrollment, get_cohorts, get_admin_courses } from '../api-client'
import type { EnrollmentResponse, ReviewEnrollmentRequest, CohortResponse, CourseResponse } from '../types'
import { STATUS_OPTIONS, REVIEW_STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function ReviewPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([])
  const [cohorts, setCohorts] = useState<CohortResponse[]>([])
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [cohortFilter, setCohortFilter] = useState<string>('')
  const [courseFilter, setCourseFilter] = useState<string>('')
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [selectedEnrollment, setSelectedEnrollment] = useState<EnrollmentResponse | null>(null)
  const [reviewForm, setReviewForm] = useState<ReviewEnrollmentRequest>({ status: 'APPROVED', feedback: '' })
  const [reviewing, setReviewing] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadEnrollments()
  }, [statusFilter, cohortFilter, courseFilter])

  const loadData = async () => {
    try {
      const [cohortsData, coursesData] = await Promise.all([
        get_cohorts(),
        get_admin_courses()
      ])
      setCohorts(cohortsData.cohorts)
      setCourses(coursesData.courses)
      await loadEnrollments()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEnrollments = async () => {
    try {
      const params: any = {}
      if (statusFilter && statusFilter !== 'ALL') params.status = statusFilter
      if (cohortFilter) params.cohort_id = cohortFilter
      if (courseFilter) params.course_id = courseFilter
      
      const data = await get_faculty_enrollments(params)
      setEnrollments(data.enrollments)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleReview = (enrollment: EnrollmentResponse) => {
    setSelectedEnrollment(enrollment)
    setReviewForm({ status: 'APPROVED', feedback: '' })
    setShowReviewModal(true)
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEnrollment) return

    setReviewing(true)
    try {
      const updated = await review_enrollment(selectedEnrollment.id, reviewForm)
      setEnrollments(prev => prev.map(e => e.id === updated.id ? updated : e))
      setShowReviewModal(false)
      setToast('Review submitted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setReviewing(false)
    }
  }

  const columns: Column<EnrollmentResponse>[] = [
    {
      key: 'student',
      header: 'Student Name',
      render: (_, row) => `${row.student.first_name} ${row.student.last_name}`
    },
    {
      key: 'cohort',
      header: 'Cohort Name',
      render: (_, row) => row.cohort.name
    },
    {
      key: 'courses',
      header: 'Course Count',
      render: (_, row) => row.courses.length
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <span className={`status-pill status-${row.status.toLowerCase().replace('_', '-')}`}>
          {row.status.replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'submitted_at',
      header: 'Submitted At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'reviewed_at',
      header: 'Reviewed At',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Pending'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => handleReview(row)}
          disabled={row.status !== 'PENDING'}
        >
          Review
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Faculty Review</h1>
        <p className="page-subtitle">Review pending enrollment submissions</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Cohort</label>
          <select
            className="form-select"
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
          >
            <option value="">All Cohorts</option>
            {cohorts.map(cohort => (
              <option key={cohort.id} value={cohort.id}>{cohort.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Course</label>
          <select
            className="form-select"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>{course.code} - {course.title}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={loadEnrollments}>
          Refresh
        </button>
      </div>

      <div className="card">
        <DataTable
          data={enrollments}
          columns={columns}
          loading={loading}
          emptyMessage="No enrollments found. Try adjusting your filters."
        />
      </div>

      {showReviewModal && selectedEnrollment && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Review Enrollment</h3>
              <button onClick={() => setShowReviewModal(false)} style={{ border: 'none', background: 'none' }}>×</button>
            </div>
            <form onSubmit={handleSubmitReview}>
              <div className="modal-body">
                <div style={{ marginBottom: 'var(--spacing-md)' }}>
                  <h4>Student: {selectedEnrollment.student.first_name} {selectedEnrollment.student.last_name}</h4>
                  <p>Cohort: {selectedEnrollment.cohort.name}</p>
                  <p>Courses: {selectedEnrollment.courses.length}</p>
                  <div style={{ marginTop: 'var(--spacing-sm)' }}>
                    {selectedEnrollment.courses.map(course => (
                      <div key={course.id} style={{ fontSize: '14px', color: 'var(--color-gray-600)' }}>
                        • {course.code} - {course.title} ({course.credits} credits)
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Review Status *</label>
                  <select
                    className="form-select"
                    value={reviewForm.status}
                    onChange={(e) => setReviewForm({ ...reviewForm, status: e.target.value as any })}
                    required
                  >
                    {REVIEW_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Feedback *</label>
                  <textarea
                    className="form-textarea"
                    value={reviewForm.feedback}
                    onChange={(e) => setReviewForm({ ...reviewForm, feedback: e.target.value })}
                    placeholder="Provide detailed feedback for the student..."
                    required
                    minLength={10}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={reviewing}>
                  {reviewing ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-sm)', border: 'none', background: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}