import { useState, useEffect } from 'react'
import { get_student_enrollments } from '../api-client'
import type { EnrollmentResponse } from '../types'
import { STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function ItemsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')

  useEffect(() => {
    loadEnrollments()
  }, [statusFilter])

  const loadEnrollments = async () => {
    setLoading(true)
    try {
      const params = statusFilter && statusFilter !== 'ALL' ? { status: statusFilter as any } : {}
      const data = await get_student_enrollments(params)
      setEnrollments(data.enrollments)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const columns: Column<EnrollmentResponse>[] = [
    {
      key: 'cohort',
      header: 'Cohort',
      render: (_, row) => row.cohort.name
    },
    {
      key: 'courses',
      header: 'Courses',
      render: (_, row) => `${row.courses.length} courses`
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
      header: 'Submitted',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Not submitted'
    },
    {
      key: 'reviewed_at',
      header: 'Reviewed',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Pending'
    },
    {
      key: 'feedback',
      header: 'Feedback',
      render: (value) => String(value || 'No feedback yet')
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollment Status</h1>
        <p className="page-subtitle">Track your enrollment submissions</p>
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

      {error && (
        <div style={{
          padding: 'var(--spacing-md)',
          backgroundColor: 'var(--color-danger)',
          color: 'var(--color-white)',
          borderRadius: 'var(--border-radius)',
          marginTop: 'var(--spacing-md)'
        }}>
          {error}
        </div>
      )}
    </div>
  )
}