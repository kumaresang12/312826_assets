import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_students, get_courses, get_enrollments, get_documents } from '../api-client'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    students: 0,
    courses: 0,
    enrollments: 0,
    documents: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadStats = async () => {
    try {
      setLoading(true)
      const [studentsRes, coursesRes, enrollmentsRes, documentsRes] = await Promise.all([
        get_students({ page_size: 1 }),
        get_courses({ page_size: 1 }),
        get_enrollments({ page_size: 1 }),
        get_documents({ page_size: 1 })
      ])
      setStats({
        students: studentsRes.total,
        courses: coursesRes.total,
        enrollments: enrollmentsRes.total,
        documents: documentsRes.total
      })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button onClick={loadStats} className="button button-secondary">
            🔄 Refresh
          </button>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton skeleton-row"></div>
              <div className="loading-skeleton skeleton-row" style={{ width: '60%' }}></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button onClick={loadStats} className="button button-secondary">
            🔄 Refresh
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error loading dashboard: {error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={loadStats} className="button button-secondary">
          🔄 Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/courses')}>
          <div className="stat-value">{stats.courses}</div>
          <div className="stat-label">Total Courses</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/enrollments')}>
          <div className="stat-value">{stats.enrollments}</div>
          <div className="stat-label">Total Enrollments</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/documents')}>
          <div className="stat-value">{stats.documents}</div>
          <div className="stat-label">Total Documents</div>
        </div>
      </div>
    </div>
  )
}