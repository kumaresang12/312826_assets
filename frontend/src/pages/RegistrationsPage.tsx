import { useState, useEffect } from 'react'
import { get_registrations, delete_registration } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { RegistrationResponse, RegistrationListParams } from '../types'
import { REGISTRATION_STATUS_OPTIONS } from '../types'

export default function RegistrationsPage() {
  const [registrations, setRegistrations] = useState<RegistrationResponse[]>([])
  const [filters, setFilters] = useState<RegistrationListParams>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [dropping, setDropping] = useState<string | null>(null)

  const loadData = async (params: RegistrationListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_registrations(params)
      setRegistrations(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleDrop = async (id: string) => {
    if (!window.confirm('Are you sure you want to drop this course?')) return
    
    setDropping(id)
    try {
      await delete_registration(id)
      setRegistrations(prev => prev.filter(r => r.id !== id))
      setToast('Course dropped successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setDropping(null)
    }
  }

  const columns: Column<RegistrationResponse>[] = [
    {
      key: 'course',
      header: 'Course Code',
      render: (_, row) => row.course.code
    },
    {
      key: 'course',
      header: 'Course Title',
      render: (_, row) => row.course.title
    },
    {
      key: 'course',
      header: 'Credits',
      render: (_, row) => row.course.credits ? String(row.course.credits) : '-'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'registered_at',
      header: 'Registration Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        row.status !== 'dropped' ? (
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleDrop(row.id)}
            disabled={dropping === row.id}
          >
            {dropping === row.id ? 'Dropping...' : 'Drop'}
          </button>
        ) : null
      )
    }
  ]

  if (loading) return <div className="loading">Loading registrations...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Registrations</h1>
        <p className="page-description">Manage course registrations and schedule</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Registrations</h2>
        </div>
        
        <div className="card-body">
          <div className="filters">
            <div className="input-group">
              <label>Term</label>
              <select
                className="select"
                value={filters.term || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, term: e.target.value || undefined }))}
              >
                <option value="">All Terms</option>
                <option value="2024-spring">Spring 2024</option>
                <option value="2024-summer">Summer 2024</option>
                <option value="2024-fall">Fall 2024</option>
              </select>
            </div>
            
            <div className="input-group">
              <label>Status</label>
              <select
                className="select"
                value={filters.status?.[0] || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value ? [e.target.value as any] : undefined 
                }))}
              >
                <option value="">All Status</option>
                {REGISTRATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
          
          <DataTable data={registrations} columns={columns} />
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}