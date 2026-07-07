import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_student_cohort, get_faculty_dashboard, get_cohorts } from '../api-client'
import type { CohortResponse, FacultyDashboardResponse, CohortListResponse } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [user] = useState(() => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  })
  const [cohort, setCohort] = useState<CohortResponse | null>(null)
  const [facultyData, setFacultyData] = useState<FacultyDashboardResponse | null>(null)
  const [adminData, setAdminData] = useState<CohortListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadDashboardData()
  }, [user])

  const loadDashboardData = async () => {
    if (!user) return
    
    try {
      if (user.role === 'STUDENT') {
        const data = await get_student_cohort()
        setCohort(data)
      } else if (user.role === 'FACULTY') {
        const data = await get_faculty_dashboard()
        setFacultyData(data)
      } else if (user.role === 'ADMIN') {
        const data = await get_cohorts()
        setAdminData(data)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="empty-state">
        Please log in to view the dashboard.
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back, {user.first_name} {user.last_name}</p>
      </div>

      {user.role === 'STUDENT' && (
        <div>
          {cohort ? (
            <div className="grid grid-cols-2">
              <div className="card">
                <div className="card-header">
                  <h3>Your Cohort</h3>
                </div>
                <div className="card-body">
                  <h4 style={{ marginBottom: 'var(--spacing-sm)' }}>{cohort.name}</h4>
                  <p style={{ marginBottom: 'var(--spacing-sm)', color: 'var(--color-gray-600)' }}>
                    {cohort.description}
                  </p>
                  <div style={{ display: 'flex', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)' }}>
                    <span className={`status-pill status-${cohort.status.toLowerCase()}`}>
                      {cohort.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '14px', color: 'var(--color-gray-600)' }}>
                    Students: {cohort.student_count} / {cohort.capacity}
                  </p>
                </div>
              </div>
              
              <div className="card">
                <div className="card-header">
                  <h3>Quick Actions</h3>
                </div>
                <div className="card-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)' }}>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => navigate('/courses')}
                    >
                      Browse Courses
                    </button>
                    <button 
                      className="btn btn-secondary" 
                      onClick={() => navigate('/enrollment-status')}
                    >
                      Check Enrollment Status
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <h3>No Cohort Assigned</h3>
                  <p>You are not currently assigned to a cohort.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {user.role === 'FACULTY' && facultyData && (
        <div>
          <div className="grid grid-cols-3">
            <div className="card stats-card">
              <div className="stats-number">{facultyData.pending_count}</div>
              <div className="stats-label">Pending Reviews</div>
            </div>
            <div className="card stats-card">
              <div className="stats-number">{facultyData.total_reviewed}</div>
              <div className="stats-label">Total Reviewed</div>
            </div>
            <div className="card stats-card">
              <div className="stats-number">{facultyData.approval_rate.toFixed(1)}%</div>
              <div className="stats-label">Approval Rate</div>
            </div>
          </div>
          
          <div style={{ marginTop: 'var(--spacing-xl)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-lg)' }}>
              <h2>Recent Activity</h2>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate('/faculty-review')}
              >
                Review Enrollments
              </button>
            </div>
            
            {facultyData.recent_activity.length > 0 ? (
              <div className="card">
                <div className="card-body">
                  {facultyData.recent_activity.map(enrollment => (
                    <div key={enrollment.id} style={{ 
                      padding: 'var(--spacing-md)',
                      borderBottom: '1px solid var(--color-gray-200)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <h4>{enrollment.student.first_name} {enrollment.student.last_name}</h4>
                        <p style={{ color: 'var(--color-gray-600)', fontSize: '14px' }}>
                          {enrollment.cohort.name} - {enrollment.courses.length} courses
                        </p>
                      </div>
                      <span className={`status-pill status-${enrollment.status.toLowerCase().replace('_', '-')}`}>
                        {enrollment.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="empty-state">
                No recent activity
              </div>
            )}
          </div>
        </div>
      )}

      {user.role === 'ADMIN' && adminData && (
        <div>
          <div className="grid grid-cols-4">
            <div className="card stats-card">
              <div className="stats-number">{adminData.cohorts.length}</div>
              <div className="stats-label">Total Cohorts</div>
            </div>
            <div className="card stats-card">
              <div className="stats-number">
                {adminData.cohorts.filter(c => c.status === 'ACTIVE').length}
              </div>
              <div className="stats-label">Active Cohorts</div>
            </div>
            <div className="card stats-card">
              <div className="stats-number">
                {adminData.cohorts.reduce((sum, c) => sum + c.student_count, 0)}
              </div>
              <div className="stats-label">Total Students</div>
            </div>
            <div className="card stats-card">
              <div className="stats-number">
                {adminData.cohorts.reduce((sum, c) => sum + c.capacity, 0)}
              </div>
              <div className="stats-label">Total Capacity</div>
            </div>
          </div>
          
          <div style={{ marginTop: 'var(--spacing-xl)' }}>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-lg)' }}>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate('/admin-cohorts')}
              >
                Manage Cohorts
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate('/admin-users')}
              >
                Manage Users
              </button>
            </div>
          </div>
        </div>
      )}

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