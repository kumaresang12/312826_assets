import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_audit_logs, get_students } from '../api-client'
import type { AuditLog, AuditLogsListParams, Student } from '../types'
import { ENTITY_TYPE_OPTIONS } from '../types'

function AuditLogsPage() {
  const navigate = useNavigate()
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [expandedChanges, setExpandedChanges] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<AuditLogsListParams>({
    page: 1,
    page_size: 20
  })

  const loadAuditLogs = async (params: AuditLogsListParams = filters) => {
    try {
      setLoading(true)
      const [auditResponse, studentsResponse] = await Promise.all([
        get_audit_logs(params),
        get_students({ page: 1, page_size: 1000 })
      ])
      
      setAuditLogs(auditResponse.items)
      setStudents(studentsResponse.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAuditLogs(filters)
  }, [filters])

  const clearFilters = () => {
    const clearedFilters = { page: 1, page_size: 20 }
    setFilters(clearedFilters)
    loadAuditLogs(clearedFilters)
  }

  const exportLogs = () => {
    setToast('Export functionality would be implemented here')
  }

  const navigateToEntity = (entityType: string, entityId: string) => {
    switch (entityType) {
      case 'student':
        navigate(`/students/${entityId}`)
        break
      case 'hold':
        navigate('/holds')
        break
      case 'payment':
        navigate('/payments')
        break
      case 'document':
        navigate('/documents')
        break
    }
  }

  const columns: Column<AuditLog>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'entity_type', header: 'Entity Type' },
    { key: 'action', header: 'Action' },
    { key: 'user_id', header: 'User' },
    {
      key: 'entity_id',
      header: 'Entity',
      render: (value, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigateToEntity(row.entity_type, String(value))}
        >
          {String(value).substring(0, 8)}...
        </button>
      )
    },
    {
      key: 'changes',
      header: 'Changes',
      render: (value, row) => value ? (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => setExpandedChanges(expandedChanges === row.id ? null : row.id)}
        >
          {expandedChanges === row.id ? '▼ Hide' : '▶ View'}
        </button>
      ) : null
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
          <label className="filter-label">Action</label>
          <input
            className="input"
            type="text"
            placeholder="Search by action"
            value={filters.action || ''}
            onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Entity Type</label>
          <select
            className="select"
            value={filters.entity_type || ''}
            onChange={(e) => setFilters({ ...filters, entity_type: e.target.value as any, page: 1 })}
          >
            <option value="">All types</option>
            {ENTITY_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            className="input"
            type="date"
            value={filters.start_date || ''}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            className="input"
            type="date"
            value={filters.end_date || ''}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value, page: 1 })}
          />
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadAuditLogs(filters)}
        >
          Search
        </button>
        <button
          className="btn btn-secondary"
          onClick={clearFilters}
        >
          Clear Filters
        </button>
        <button
          className="btn btn-primary"
          onClick={exportLogs}
        >
          Export
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Audit Logs</h3>
        </div>
        <div className="card-content">
          <DataTable
            data={auditLogs}
            columns={columns}
            loading={loading}
          />
          
          {expandedChanges && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--background)', borderRadius: '0.375rem' }}>
              <h4>Changes for {expandedChanges}:</h4>
              <pre style={{ fontSize: '0.875rem', whiteSpace: 'pre-wrap', marginTop: '0.5rem' }}>
                {JSON.stringify(auditLogs.find(log => log.id === expandedChanges)?.changes, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}
    </>
  )
}

export default AuditLogsPage