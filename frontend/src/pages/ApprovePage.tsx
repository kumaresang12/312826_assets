import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { AttendanceRecord, AttendanceRecordListParams } from '../types'
import { get_attendance_records, approve_attendance_record } from '../api-client'

export default function ApprovePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadPendingRecords()
  }, [])

  const loadPendingRecords = async () => {
    try {
      setLoading(true)
      const filters: AttendanceRecordListParams = {
        approval_status: 'pending'
      }
      const response = await get_attendance_records(filters)
      setRecords(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      await approve_attendance_record(id)
      loadPendingRecords()
      setToast('Attendance record approved successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { key: 'user_name', header: 'Teacher' },
    { key: 'department_name', header: 'Department' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${String(value).replace('_', '-')}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'check_in_time', header: 'Check In' },
    { key: 'check_out_time', header: 'Check Out' },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, record) => (
        <button 
          className="btn btn-sm btn-success"
          onClick={() => handleApprove(record.id)}
        >
          Approve
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
        <p className="page-subtitle">Review and approve pending attendance records</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Records Awaiting Approval</h2>
          <button className="btn btn-secondary" onClick={loadPendingRecords}>
            Refresh
          </button>
        </div>
        <div className="card-body">
          <DataTable 
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No pending approvals"
          />
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', fontSize: '1.2rem' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}