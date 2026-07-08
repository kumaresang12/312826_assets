import { useState, useEffect } from 'react'
import { get_student_transcript, download_transcript_pdf } from '../api-client'
import type { Transcript } from '../types'

export default function TranscriptPage() {
  const [transcript, setTranscript] = useState<Transcript | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [expandedSemesters, setExpandedSemesters] = useState<Set<string>>(new Set())

  useEffect(() => {
    const loadTranscript = async () => {
      try {
        const data = await get_student_transcript()
        setTranscript(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadTranscript()
  }, [])

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true)
      const blob = await download_transcript_pdf()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `transcript_${transcript?.student_info.student_id || 'student'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Download error:', err)
    } finally {
      setDownloading(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const toggleSemester = (semester: string) => {
    setExpandedSemesters(prev => {
      const newSet = new Set(prev)
      if (newSet.has(semester)) {
        newSet.delete(semester)
      } else {
        newSet.add(semester)
      }
      return newSet
    })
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
        <h1 className="page-title">Transcript</h1>
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      </div>
    )
  }

  if (!transcript) {
    return (
      <div className="page-header">
        <h1 className="page-title">Transcript</h1>
        <div className="empty-state">
          <p>No transcript data available</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Academic Transcript</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={handleDownloadPDF}
            disabled={downloading}
          >
            {downloading ? 'Downloading...' : 'Download PDF'}
          </button>
          <button className="btn btn-secondary" onClick={handlePrint}>
            Print
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Information</h2>
        </div>
        <div>
          <p><strong>Name:</strong> {transcript.student_info.name}</p>
          <p><strong>Student ID:</strong> {transcript.student_info.student_id}</p>
          <p><strong>Email:</strong> {transcript.student_info.email}</p>
          <p><strong>Department:</strong> {transcript.student_info.department}</p>
          <p><strong>Program:</strong> {transcript.student_info.program}</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Academic Summary</h2>
        </div>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{transcript.summary.cumulative_gpa?.toFixed(2) || 'N/A'}</div>
            <div className="stat-label">Cumulative GPA</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{transcript.summary.total_credits || 0}</div>
            <div className="stat-label">Total Credits</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              <span className={`badge ${
                transcript.summary.graduation_status === 'graduated' ? 'badge-success' :
                transcript.summary.graduation_status === 'on_probation' ? 'badge-warning' :
                'badge-primary'
              }`}>
                {transcript.summary.graduation_status === 'in_progress' ? 'In Progress' :
                 transcript.summary.graduation_status === 'graduated' ? 'Graduated' :
                 transcript.summary.graduation_status === 'on_probation' ? 'On Probation' :
                 'Unknown'}
              </span>
            </div>
            <div className="stat-label">Status</div>
          </div>
          {transcript.summary.degree_awarded && (
            <div className="stat-card">
              <div className="stat-value" style={{ fontSize: '1rem' }}>{transcript.summary.degree_awarded}</div>
              <div className="stat-label">Degree Awarded</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Academic Record</h2>
        </div>
        
        {transcript.academic_record.map((semesterRecord, index) => (
          <div key={index} style={{ marginBottom: '1rem', border: '1px solid var(--color-gray-200)', borderRadius: 'var(--border-radius)' }}>
            <div 
              style={{ 
                padding: '1rem',
                backgroundColor: 'var(--color-gray-50)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
              onClick={() => toggleSemester(`${semesterRecord.semester}-${semesterRecord.academic_year}`)}
            >
              <div>
                <h3 style={{ margin: 0 }}>{semesterRecord.semester} {semesterRecord.academic_year}</h3>
                <p style={{ margin: '0.25rem 0 0', color: 'var(--color-gray-600)' }}>
                  GPA: {semesterRecord.semester_gpa?.toFixed(2) || 'N/A'} | 
                  Credits: {semesterRecord.semester_credits || 0}
                </p>
              </div>
              <span>{expandedSemesters.has(`${semesterRecord.semester}-${semesterRecord.academic_year}`) ? '−' : '+'}</span>
            </div>
            
            {expandedSemesters.has(`${semesterRecord.semester}-${semesterRecord.academic_year}`) && semesterRecord.courses && (
              <div style={{ padding: '1rem' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Title</th>
                      <th>Grade</th>
                      <th>GPA Points</th>
                      <th>Credits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {semesterRecord.courses.map((course) => (
                      <tr key={course.id}>
                        <td>{course.course_code}</td>
                        <td>{course.course_title}</td>
                        <td>
                          <span className={`badge grade-${course.grade.toLowerCase()}`}>
                            {course.grade}
                          </span>
                        </td>
                        <td>{course.gpa_points.toFixed(2)}</td>
                        <td>{course.credits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}