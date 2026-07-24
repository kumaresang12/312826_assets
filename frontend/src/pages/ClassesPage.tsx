import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_classes } from '../api-client'
import type { ClassResponse, ClassListParams } from '../types'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ClassListParams>({})
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_classes(filters)
      setClasses(response.classes)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const columns: Column<ClassResponse>[] = [
    {
      key: 'name',
      header: 'Class Name',
      render: (value, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/attendance?class_id=${row.id}`)}
        >
          {value}
        </button>
      )
    },
    { key: 'grade', header: 'Grade' },
    { key: 'teacher_name', header: 'Teacher' },
    {
      key: 'student_count',
      header: 'Students',
      render: (value, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/students?class_id=${row.id}`)}
        >
          {value} students
        </button>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    }
  ]

  if (loading) {
    return <div className="loading">Loading classes...</div>
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Classes</h1>
      </div>

      <div className="card">
        <DataTable data={classes} columns={columns} />
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}