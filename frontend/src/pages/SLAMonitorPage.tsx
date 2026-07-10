import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { get_sla_status } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { SLAStatus as SLAStatusInterface, Priority } from '../types'
import { PRIORITY_OPTIONS, SLA_STATUS_OPTIONS } from '../types'

const SLAMonitorPage = () => {
  const [slaData, setSlaData] = useState<SLAStatusInterface[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedPriorities, setSelectedPriorities] = useState<Priority[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_sla_status()
      setSlaData(data.tickets)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handlePriorityChange = (priority: Priority, checked: boolean) => {
    setSelectedPriorities(prev => 
      checked 
        ? [...prev, priority]
        : prev.filter(p => p !== priority)
    )
  }

  const handleStatusChange = (status: string, checked: boolean) => {
    setSelectedStatuses(prev => 
      checked 
        ? [...prev, status]
        : prev.filter(s => s !== status)
    )
  }

  const filteredData = slaData.filter(ticket => {
    const matchesPriority = selectedPriorities.length === 0 || selectedPriorities.includes(ticket.priority)
    const matchesStatus = selectedStatuses.length === 0 || selectedStatuses.includes(ticket.sla_status)
    return matchesPriority && matchesStatus
  })

  const formatTimeRemaining = (minutes: number) => {
    if (minutes < 0) return 'Overdue'
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return `${hours}h ${mins}m`
  }

  const columns: Column<SLAStatusInterface>[] = [
    {
      key: 'ticket_number',
      header: 'Ticket #',
      render: (value, row) => (
        <Link to={`/tickets/${row.ticket_id}`} className="ticket-number">
          {String(value)}
        </Link>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`badge badge-priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'sla_status',
      header: 'SLA Status',
      render: (value) => (
        <span className={`badge badge-sla-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'time_remaining',
      header: 'Time Remaining',
      render: (value) => (
        <span style={{
          color: Number(value) < 60 ? 'var(--danger)' : 
                Number(value) < 240 ? 'var(--warning)' : 'var(--text)'
        }}>
          {formatTimeRemaining(Number(value))}
        </span>
      )
    },
    {
      key: 'response_due_at',
      header: 'Response Due',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
    {
      key: 'resolution_due_at',
      header: 'Resolution Due',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">SLA Monitor</h1>
        <button onClick={loadData} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Priority</label>
          <div className="checkbox-group">
            {PRIORITY_OPTIONS.map(priority => (
              <div key={priority} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`priority-${priority}`}
                  checked={selectedPriorities.includes(priority)}
                  onChange={(e) => handlePriorityChange(priority, e.target.checked)}
                />
                <label htmlFor={`priority-${priority}`}>{priority}</label>
              </div>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">SLA Status</label>
          <div className="checkbox-group">
            {SLA_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`status-${status}`}
                  checked={selectedStatuses.includes(status)}
                  onChange={(e) => handleStatusChange(status, e.target.checked)}
                />
                <label htmlFor={`status-${status}`}>{status}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {filteredData.filter(t => t.sla_status === 'GREEN').length}
            </div>
            <div className="stat-label">On Track</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--warning)' }}>
              {filteredData.filter(t => ['YELLOW', 'ORANGE'].includes(t.sla_status)).length}
            </div>
            <div className="stat-label">At Risk</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--danger)' }}>
              {filteredData.filter(t => ['RED', 'BREACHED'].includes(t.sla_status)).length}
            </div>
            <div className="stat-label">Critical</div>
          </div>
        </div>
      </div>

      <DataTable
        data={filteredData}
        columns={columns}
        loading={loading}
        emptyMessage="No SLA data found"
      />
    </div>
  )
}

export default SLAMonitorPage