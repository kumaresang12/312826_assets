import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_student_grades } from '../api-client'
import DataTable from '../components/DataTable'
import type { Grade, GradesList, StudentGradesParams } from '../types'
import type { Column } from '../components/DataTable'

export default function GradesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [grades, setGrades] = useState<GradesList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentGradesParams>({
    semester: searchParams.get('semester') || '',
    course_code: searchParams.get('course_code') || '',
    page: 1,
    page_size: 20
  })
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  useEffect(() => {
    const loadGrades = async () => {
      try {
        setLoading(true)
        const data = await get_student_grades(filters)
        setGrades(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadGrades()
  }, [filters])

  const handleFilterChange = (key: keyof StudentGradesParams, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? Number(value) : 1
    }))
  }

  const toggleRowExpansion = (gradeId: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev)
      if (newSet.has(gradeId)) {
        newSet.delete(gradeId)
      } else {
        newSet.add(gradeId)
      }
      return newSet
    })
  }

  const columns: Column<Grade>[] = [
    { key: 'course_code', header: 'Course Code' },
    { key: 'course_title', header: 'Course Title' },
    { key: 'semester', header: 'Semester' },
    { 
      key: 'grade', 
      header: 'Grade',
      render: (value) => (
        <span className={`badge grade-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'gpa_points', header: 'GPA Points', render: (value) => Number(value).toFixed(2) },
    { key: 'credits', header: 'Credits' },
    {
      key: 'instructor_feedback',
      header: 'Feedback',
      render: (value, row) => (
        value ? (
          <button 
            className="btn btn-secondary" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => toggleRowExpansion(row.id)}
          >
            {expandedRows.has(row.id) ? 'Hide' : 'Show'}
          </button>
        ) : 'None'
      )
    }
  ]

  const exportToCSV = () => {
    if (!grades?.items.length) return
    
    const headers = ['Course Code', 'Course Title', 'Semester', 'Grade', 'GPA Points', 'Credits']
    const csvContent = [
      headers.join(','),
      ...grades.items.map(grade => [
        grade.course_code,
        grade.course_title,
        grade.semester,
        grade.grade,
        grade.gpa_points,
        grade.credits
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `grades_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Grades</h1>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Semester</label>
          <select
            className="form-select"
            value={filters.semester || ''}
            onChange={(e) => handleFilterChange('semester', e.target.value)}
          >
            <option value="">All Semesters</option>
            <option value="Fall 2023">Fall 2023</option>
            <option value="Spring 2024">Spring 2024</option>
            <option value="Fall 2024">Fall 2024</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Course Code</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. CS101"
            value={filters.course_code || ''}
            onChange={(e) => handleFilterChange('course_code', e.target.value)}
          />
        </div>

        <button className="btn btn-secondary" onClick={exportToCSV}>
          Export CSV
        </button>
      </div>

      <DataTable
        data={grades?.items || []}
        columns={columns}
        loading={loading}
        emptyMessage="No grades found."
      />

      {grades?.items.map(grade => 
        expandedRows.has(grade.id) && grade.instructor_feedback ? (
          <div key={`feedback-${grade.id}`} className="card" style={{ marginTop: '0.5rem', marginBottom: '0.5rem' }}>
            <h4>Feedback for {grade.course_code}</h4>
            <p>{grade.instructor_feedback}</p>
            {grade.comments && (
              <>
                <h5>Additional Comments:</h5>
                <p>{grade.comments}</p>
              </>
            )}
          </div>
        ) : null
      )}

      {grades && grades.total_pages && grades.total_pages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={filters.page === 1}
          >
            Previous
          </button>
          
          <span>Page {filters.page} of {grades.total_pages}</span>
          
          <button 
            onClick={() => handleFilterChange('page', Math.min(grades.total_pages || 1, (filters.page || 1) + 1))}
            disabled={filters.page === grades.total_pages}
          >
            Next
          </button>
        </div>
      )}

      {error && (
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      )}
    </div>
  )
}