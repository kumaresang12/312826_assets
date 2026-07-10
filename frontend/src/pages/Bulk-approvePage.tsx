import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { AttendanceRecord, AttendanceRecordListParams } from '../types'
import { get_attendance_records, bulk_approve_attendance } from '../api-client'

export default function BulkApprovePage() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [selectedRecords, setSelectedRecords] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [comments, setComments] = useState('')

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

  const handleBulkApprove = async () => {
    if (selectedRecords.length === 0) {
      setToast('Please select records to approve')
      return
    }

    try {
      const result = await bulk_approve_attendance({
        record_ids: selectedRecords,
        comments: comments || undefined
      })
      
      setSelectedRecords([])
      setComments('')
      loadPendingRecords()
      
      if (result.failed_records.length > 0) {
        setToast(`Approved ${result.approved_count} records. ${result.failed_records.length} failed.`)
      } else {
        setToast(`Successfully approved ${result.approved_count} records`)
      }
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleSelectAll = () => {
    if (selectedRecords.length === records.length) {
      setSelectedRecords([])
    } else {
      setSelectedRecords(records.map(r => r.id))
    }
  }

  const columns: Column<AttendanceRecord>[] = [
    {
      key: 'id',
      header: (
        <input
          type="checkbox"
          checked={selectedRecords.length === records.length && records.length > 0}
          onChange={handleSelectAll}
        />
      ) as any,
      render: (_, record) => (
        <input
          type="checkbox"
          checked={selectedRecords.includes(record.id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedRecords([...selectedRecords, record.id])
            } else {
              setSelectedRecords(selectedRecords.filter(id => id !== record.id))
            }
          }}
        />
      )
    },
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
    { key: 'notes', header: 'Notes' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Approval</h1>
        <p className="page-subtitle">Select multiple records for batch approval</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">Approval Actions</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Comments (Optional)</label>
              <textarea
                className="form-textarea"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Add approval comments..."
                rows={3}
              />
            </div>
            <button 
              className="btn btn-success"
              onClick={handleBulkApprove}
              disabled={selectedRecords.length === 0}
            >
              Approve Selected ({selectedRecords.length})
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pending Records</h2>
          <button className="btn btn-secondary" onClick={loadPendingRecords}>
            Refresh
          </button>
        </div>
        <div className="card-body">
          <DataTable 
            data={records}
            columns={columns}
            loading={loading}
            emptyMessage="No pending records for approval"
          />
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('Approved') ? 'success' : 'error'}`}>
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