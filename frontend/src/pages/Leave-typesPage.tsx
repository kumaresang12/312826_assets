import { useState, useEffect } from 'react'
import { get_leave_types } from '../api-client'
import DataTable from '../components/DataTable'
import type { LeaveTypeResponse } from '../types'

export default function LeaveTypesPage() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadLeaveTypes()
  }, [])

  const loadLeaveTypes = async () => {
    try {
      setLoading(true)
      const data = await get_leave_types()
      setLeaveTypes(data.leave_types)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    {
      key: 'name' as keyof LeaveTypeResponse,
      header: 'Name'
    },
    {
      key: 'code' as keyof LeaveTypeResponse,
      header: 'Code'
    },
    {
      key: 'is_paid' as keyof LeaveTypeResponse,
      header: 'Type',
      render: (value: LeaveTypeResponse[keyof LeaveTypeResponse]) => (
        <span style={{ 
          padding: '0.25rem 0.5rem', 
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.75rem',
          fontWeight: '500',
          background: value ? 'var(--success)' : 'var(--warning)',
          color: 'white'
        }}>
          {value ? 'Paid' : 'Unpaid'}
        </span>
      )
    },
    {
      key: 'requires_documentation' as keyof LeaveTypeResponse,
      header: 'Documentation',
      render: (value: LeaveTypeResponse[keyof LeaveTypeResponse]) => 
        value ? 'Required' : 'Not Required'
    },
    {
      key: 'notice_period_days' as keyof LeaveTypeResponse,
      header: 'Notice Period (Days)'
    },
    {
      key: 'max_consecutive_days' as keyof LeaveTypeResponse,
      header: 'Max Consecutive Days',
      render: (value: LeaveTypeResponse[keyof LeaveTypeResponse]) => 
        value ? String(value) : 'No Limit'
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Types</h1>
        <p className="page-subtitle">Available leave types and their configurations</p>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadLeaveTypes}>
              Retry
            </button>
          </div>
        </div>
      )}

      <DataTable
        data={leaveTypes}
        columns={columns}
        loading={loading}
        emptyMessage="No leave types found"
      />

      {leaveTypes.length > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-content">
            <p>Total leave types: {leaveTypes.length}</p>
          </div>
        </div>
      )}
    </div>
  )
}