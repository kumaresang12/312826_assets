import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { get_enrollments, update_enrollment, delete_enrollment } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { EnrollmentResponse, EnrollmentListParams, EnrollmentListResponse } from '../types'
import { ENROLLMENT_STATUS_OPTIONS } from '../types'

function EnrollmentsPage() {
  const { id } = useParams<{ id: string }>()
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([])
  const [filters, setFilters] = useState<EnrollmentListParams>({ page: 1, page_size: 20 })
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadEnrollments()
  }, [filters])

  const loadEnrollments = async () => {
    setLoading(true)
    try {
      const response: EnrollmentListResponse = await get_enrollments(filters)
      setEnrollments(response.enrollments)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (enrollmentId: string, newStatus: 'active' | 'completed' | 'dropped') => {
    setUpdating(enrollmentId)
    try {
      const updatedEnrollment = await update_enrollment(enrollmentId, { status: newStatus })
      setEnrollments(enrollments.map(e => e.id === enrollmentId ? updatedEnrollment : e))
      setToast('Enrollment status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleDelete = async (enrollmentId: string) => {
    if (!window.confirm('Are you sure you want to drop this course?')) return
    
    setDeleting(enrollmentId)
    try {
      await delete_enrollment(enrollmentId)
      setEnrollments(enrollments.filter(e => e.id !== enrollmentId))
      setToast('Successfully dropped course')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      active: 'badge-green',
      completed: 'badge-blue',
      dropped: 'badge-gray',
    }
    return badges[status as keyof typeof badges] || 'badge-gray'
  }

  const getProgressBarClass = (percentage: number) => {
    if (percentage >= 71) return 'progress-high'
    if (percentage >= 31) return 'progress-medium'
    return 'progress-low'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<EnrollmentResponse>[] = [
    {
      key: 'course',
      header: 'Course Title',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: '600' }}>{row.course.title}</div>
          <div style={{ fontSize: '0.875rem', color: 'var(--color-gray-600)' }}>
            by {row.course.instructor_name}
          </div>
        </div>
      ),
    },
    {
      key: 'course',
      header: 'Category',
      render: (_, row) => {
        const badges = {
          programming: 'badge-blue',
          design: 'badge-purple',
          business: 'badge-orange',
          science: 'badge-teal',
          language: 'badge-pink',
        }
        const badgeClass = badges[row.course.category as keyof typeof badges] || 'badge-gray'
        return <span className={`badge ${badgeClass}`}>{row.course.category}</span>
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadge(String(value))}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value, row) => (
        <div style={{ minWidth: '120px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-xs)' }}>
            <span style={{ fontSize: '0.875rem' }}>{value}%</span>
          </div>
          <div className="progress-bar">
            <div 
              className={`progress-fill ${getProgressBarClass(Number(value))}`}
              style={{ width: `${value}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'enrolled_at',
      header: 'Enrolled',
      render: (value) => formatDate(String(value)),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          {row.status === 'active' && (
            <>
              <button
                className="btn btn-success"
                onClick={() => handleStatusUpdate(row.id, 'completed')}
                disabled={updating === row.id}
                style={{ fontSize: '0.75rem', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
              >
                {updating === row.id ? <span className="loading-spinner" /> : 'Complete'}
              </button>
              <button
                className="btn btn-error"
                onClick={() => handleDelete(row.id)}
                disabled={deleting === row.id}
                style={{ fontSize: '0.75rem', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
              >
                {deleting === row.id ? <span className="loading-spinner" /> : 'Drop'}
              </button>
            </>
          )}
          {row.status === 'completed' && (
            <button
              className="btn btn-primary"
              onClick={() => handleStatusUpdate(row.id, 'active')}
              disabled={updating === row.id}
              style={{ fontSize: '0.75rem', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
            >
              {updating === row.id ? <span className="loading-spinner" /> : 'Resume'}
            </button>
          )}
          {row.status === 'dropped' && (
            <button
              className="btn btn-primary"
              onClick={() => handleStatusUpdate(row.id, 'active')}
              disabled={updating === row.id}
              style={{ fontSize: '0.75rem', padding: 'var(--spacing-xs) var(--spacing-sm)' }}
            >
              {updating === row.id ? <span className="loading-spinner" /> : 'Re-enroll'}
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="container">
      {toast && (
        <div className={`toast ${toast.includes('successfully') || toast.includes('Successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-md)', background: 'none', border: 'none' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
          >
            <option value="">All Statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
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
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
            <h2>My Enrollments ({total})</h2>
          </div>

          <DataTable<EnrollmentResponse> data={enrollments} columns={columns} />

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

export default EnrollmentsPage