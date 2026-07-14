import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_holds, create_hold, update_hold_status, get_students } from '../api-client'
import type { Hold, HoldsListParams, CreateHoldRequest, Student } from '../types'
import { HOLD_TYPE_OPTIONS, HOLD_STATUS_OPTIONS } from '../types'

interface HoldWithStudent extends Hold {
  student?: Student;
}

function HoldsPage() {
  const navigate = useNavigate()
  const [holds, setHolds] = useState<HoldWithStudent[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<HoldsListParams>({
    page: 1,
    page_size: 20
  })
  
  const [createForm, setCreateForm] = useState<CreateHoldRequest>({
    student_id: '',
    hold_type: 'financial',
    reason: ''
  })

  const loadHolds = async (params: HoldsListParams = filters) => {
    try {
      setLoading(true)
      const [holdsResponse, studentsResponse] = await Promise.all([
        get_holds(params),
        get_students({ page: 1, page_size: 1000 })
      ])
      
      const holdsWithStudents = holdsResponse.items.map(hold => ({
        ...hold,
        student: studentsResponse.items.find(s => s.id === hold.student_id)
      }))
      
      setHolds(holdsWithStudents)
      setStudents(studentsResponse.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHolds(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newHold = await create_hold(createForm)
      const student = students.find(s => s.id === newHold.student_id)
      setHolds([{ ...newHold, student }, ...holds])
      setShowCreateModal(false)
      setCreateForm({ student_id: '', hold_type: 'financial', reason: '' })
      setToast('Hold created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (holdId: string, status: string) => {
    setRunning(holdId)
    try {
      const updatedHold = await update_hold_status(holdId, { status })
      setHolds(holds.map(h => h.id === updatedHold.id ? { ...updatedHold, student: h.student } : h))
      setToast('Hold status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setRunning(null)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active': return 'badge-red'
      case 'resolved': return 'badge-green'
      case 'escalated': return 'badge-yellow'
      default: return 'badge-gray'
    }
  }

  const getTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'financial': return 'badge-red'
      case 'academic': return 'badge-yellow'
      case 'administrative': return 'badge-blue'
      default: return 'badge-gray'
    }
  }

  const getPriorityBadgeClass = (priority: number) => {
    switch (priority) {
      case 1: return 'badge-red'
      case 2: return 'badge-yellow'
      case 3: return 'badge-blue'
      default: return 'badge-gray'
    }
  }

  const columns: Column<HoldWithStudent>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/students/${row.student_id}`)}
        >
          {row.student ? `${row.student.first_name} ${row.student.last_name}` : 'Unknown'}
        </button>
      )
    },
    {
      key: 'hold_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${getTypeBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge ${getStatusBadgeClass(String(value))}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
          disabled={running === row.id}
          style={{ border: 'none', background: 'transparent', color: 'inherit' }}
        >
          {HOLD_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`badge ${getPriorityBadgeClass(Number(value))}`}>
          {Number(value) === 1 ? 'Critical' : Number(value) === 2 ? 'Important' : 'Normal'}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ]

  return (
    <>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select
            className="select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters({ ...filters, student_id: e.target.value, page: 1 })}
          >
            <option value="">All students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as any, page: 1 })}
          >
            <option value="">All types</option>
            {HOLD_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
          >
            <option value="">All statuses</option>
            {HOLD_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadHolds(filters)}
        >
          Refresh
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Hold
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Holds</h3>
        </div>
        <div className="card-content">
          <DataTable
            data={holds}
            columns={columns}
            loading={loading}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Hold</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select
                    className="select"
                    required
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                  >
                    <option value="">Select student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Hold Type</label>
                  <select
                    className="select"
                    required
                    value={createForm.hold_type}
                    onChange={(e) => setCreateForm({ ...createForm, hold_type: e.target.value as any })}
                  >
                    {HOLD_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Reason</label>
                  <textarea
                    className="textarea"
                    required
                    value={createForm.reason}
                    onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                    placeholder="Describe the reason for this hold"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Hold
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}
    </>
  )
}

export default HoldsPage