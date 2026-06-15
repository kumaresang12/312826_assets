import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student_attendance_summary, get_student } from '../api-client'
import type { AttendanceSummary, Student } from '../types'
export default function AttendanceSummaryPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<Student | null>(null)
  const [summary, setSummary] = useState<AttendanceSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [s, sum] = await Promise.all([get_student(id), get_student_attendance_summary(id)])
        setStudent(s)
        setSummary(sum)
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>
  if (error) return <div className="card"><p style={{ color: 'var(--accent-danger)' }}>{error}</p></div>
  return (
    <div>
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '16px' }}>← Back</button>
      <h2 className="page-title" style={{ marginBottom: '24px' }}>Attendance Summary: {student?.first_name} {student?.last_name}</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">📊</div>
          <div className="stat-value">{summary?.total_sessions}</div>
          <div className="stat-label">Total Sessions</div>
        </div>
        <div className="stat-card success">
          <div className="stat-icon success">✅</div>
          <div className="stat-value">{summary?.present_count}</div>
          <div className="stat-label">Present</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-icon danger">❌</div>
          <div className="stat-value">{summary?.absent_count}</div>
          <div className="stat-label">Absent</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-icon warning">⏰</div>
          <div className="stat-value">{summary?.late_count}</div>
          <div className="stat-label">Late</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon primary">📋</div>
          <div className="stat-value">{summary?.excused_count}</div>
          <div className="stat-label">Excused</div>
        </div>
        <div className="stat-card success">
          <div className="stat-icon success">📈</div>
          <div className="stat-value">{summary?.attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
      </div>
      {summary?.by_course && summary.by_course.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3 className="card-title">By Course</h3>
          <div className="table-container" style={{ marginTop: '16px' }}>
            <table className="table">
              <thead><tr><th>Course</th><th>Sessions</th><th>Present</th><th>Rate</th></tr></thead>
              <tbody>
                {summary.by_course.map(c => (
                  <tr key={c.course_id}>
                    <td>{c.course_name}</td>
                    <td>{c.total_sessions}</td>
                    <td>{c.present_count}</td>
                    <td><span className={`badge ${c.attendance_rate >= 75 ? 'success' : c.attendance_rate >= 50 ? 'warning' : 'danger'}`}>{c.attendance_rate.toFixed(1)}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}