import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_student_dashboard, get_admin_dashboard } from '../api-client'
import type { StudentDashboard, AdminDashboard } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [studentData, setStudentData] = useState<StudentDashboard | null>(null)
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const userType = localStorage.getItem('user_type')
  const isAdmin = userType === 'admin'

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        if (isAdmin) {
          const data = await get_admin_dashboard()
          setAdminData(data)
        } else {
          const data = await get_student_dashboard()
          setStudentData(data)
        }
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadDashboard()
  }, [isAdmin])

  const handleGpaClick = () => {
    navigate('/grades')
  }

  const handleCourseClick = (courseCode: string) => {
    navigate(`/grades?course_code=${courseCode}`)
  }

  const handleDownloadTranscript = () => {
    navigate('/transcript')
  }

  const handleStudentCountClick = () => {
    navigate('/admin/students')
  }

  const handleUploadCountClick = () => {
    navigate('/admin/uploads')
  }

  const handleUploadClick = (uploadId: string) => {
    navigate(`/admin/uploads/${uploadId}`)
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      </div>
    )
  }

  if (isAdmin && adminData) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Admin Dashboard</h1>
        </div>

        <div className="stats-grid">
          <div className="stat-card" onClick={handleStudentCountClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{adminData.stats.total_students || 0}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.active_students || 0}</div>
            <div className="stat-label">Active Students</div>
          </div>
          <div className="stat-card" onClick={handleUploadCountClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{adminData.stats.total_uploads || 0}</div>
            <div className="stat-label">Total Uploads</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.pending_uploads || 0}</div>
            <div className="stat-label">Pending Uploads</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.results_published_today || 0}</div>
            <div className="stat-label">Published Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{adminData.stats.student_logins_today || 0}</div>
            <div className="stat-label">Student Logins Today</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Uploads</h2>
          </div>
          {adminData.recent_uploads.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Semester</th>
                  <th>Status</th>
                  <th>Uploaded By</th>
                  <th>Created At</th>
                </tr>
              </thead>
              <tbody>
                {adminData.recent_uploads.map((upload) => (
                  <tr key={upload.id} onClick={() => handleUploadClick(upload.id)} style={{ cursor: 'pointer' }}>
                    <td>{upload.filename}</td>
                    <td>{upload.semester}</td>
                    <td>
                      <span className={`badge upload-${upload.status}`}>
                        {upload.status}
                      </span>
                    </td>
                    <td>{upload.uploaded_by}</td>
                    <td>{new Date(upload.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <p>No recent uploads</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">System Health</h2>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">
                <span className={`badge ${adminData.system_health.database_status === 'healthy' ? 'badge-success' : 'badge-danger'}`}>
                  {adminData.system_health.database_status || 'Unknown'}
                </span>
              </div>
              <div className="stat-label">Database Status</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{(adminData.system_health.storage_usage || 0).toFixed(1)}%</div>
              <div className="stat-label">Storage Usage</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{adminData.system_health.active_sessions || 0}</div>
              <div className="stat-label">Active Sessions</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (studentData) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Student Information</h2>
          </div>
          <div>
            <p><strong>Name:</strong> {studentData.student_info.name}</p>
            <p><strong>Student ID:</strong> {studentData.student_info.student_id}</p>
            <p><strong>Email:</strong> {studentData.student_info.email}</p>
            <p><strong>Department:</strong> {studentData.student_info.department}</p>
            <p><strong>Program:</strong> {studentData.student_info.program}</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card" onClick={handleGpaClick} style={{ cursor: 'pointer' }}>
            <div className="stat-value">{studentData.current_semester.gpa?.toFixed(2) || 'N/A'}</div>
            <div className="stat-label">Current Semester GPA</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{studentData.current_semester.credits_completed || 0}</div>
            <div className="stat-label">Credits Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{studentData.cumulative_stats.cumulative_gpa?.toFixed(2) || 'N/A'}</div>
            <div className="stat-label">Cumulative GPA</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{studentData.cumulative_stats.total_credits || 0}</div>
            <div className="stat-label">Total Credits</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Grade Distribution</h2>
          </div>
          <div className="stats-grid">
            {Object.entries(studentData.grade_distribution).map(([grade, count]) => (
              <div key={grade} className="stat-card">
                <div className="stat-value">
                  <span className={`badge grade-${grade.toLowerCase()}`}>
                    {count || 0}
                  </span>
                </div>
                <div className="stat-label">Grade {grade}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Results</h2>
          </div>
          {studentData.recent_results.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Title</th>
                  <th>Semester</th>
                  <th>Grade</th>
                  <th>Credits</th>
                </tr>
              </thead>
              <tbody>
                {studentData.recent_results.map((grade) => (
                  <tr key={grade.id} onClick={() => handleCourseClick(grade.course_code)} style={{ cursor: 'pointer' }}>
                    <td>{grade.course_code}</td>
                    <td>{grade.course_title}</td>
                    <td>{grade.semester}</td>
                    <td>
                      <span className={`badge grade-${grade.grade.toLowerCase()}`}>
                        {grade.grade}
                      </span>
                    </td>
                    <td>{grade.credits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <p>No recent results available</p>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/grades')}>
            View All Grades
          </button>
          <button className="btn btn-secondary" onClick={handleDownloadTranscript} style={{ marginLeft: '1rem' }}>
            Download Transcript
          </button>
        </div>
      </div>
    )
  }

  return null
}