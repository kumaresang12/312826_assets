import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_leave_balances, get_leave_requests, get_employees } from '../api-client'
import type { LeaveBalanceResponse, LeaveRequestResponse, EmployeeResponse, LeaveType } from '../types'
import { LEAVE_TYPE_OPTIONS } from '../types'

export default function LeaveBalancesPage() {
  const navigate = useNavigate()
  const [balances, setBalances] = useState<LeaveBalanceResponse[]>([])
  const [pendingRequests, setPendingRequests] = useState<LeaveRequestResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [balancesRes, requestsRes, employeesRes] = await Promise.all([
        get_leave_balances(),
        get_leave_requests({ status: 'pending' }),
        get_employees({ page_size: 100 })
      ])
      setBalances(balancesRes)
      setPendingRequests(requestsRes.items)
      setEmployees(employeesRes.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleBalanceCardClick = (leaveType: LeaveType) => {
    navigate(`/leave-requests?leave_type=${leaveType}`)
  }

  const getLeaveTypeStats = () => {
    const stats = LEAVE_TYPE_OPTIONS.map(type => {
      const typeBalances = balances.filter(b => b.leave_type === type)
      const totalEntitlement = typeBalances.reduce((sum, b) => sum + b.total_entitlement, 0)
      const totalUsed = typeBalances.reduce((sum, b) => sum + b.used_days, 0)
      const totalRemaining = typeBalances.reduce((sum, b) => sum + b.remaining_days, 0)
      
      return {
        type,
        totalEntitlement,
        totalUsed,
        totalRemaining,
        employeeCount: typeBalances.length
      }
    })
    
    return stats.filter(s => s.employeeCount > 0)
  }

  const getLeaveTypeBadgeClass = (type: LeaveType) => {
    switch (type) {
      case 'annual': return 'badge badge-annual'
      case 'sick': return 'badge badge-sick'
      case 'maternity': return 'badge badge-maternity'
      case 'paternity': return 'badge badge-paternity'
      case 'compassionate': return 'badge badge-compassionate'
      default: return 'badge badge-annual'
    }
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  const stats = getLeaveTypeStats()

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Dashboard</h2>
        <button className="btn btn-primary" onClick={() => navigate('/leave-requests')}>
          New Leave Request
        </button>
      </div>

      {error && <div className="toast">{error}</div>}

      <div className="card-grid">
        <div className="stat-card">
          <div className="stat-value">{pendingRequests.length}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{employees.filter(e => e.is_active).length}</div>
          <div className="stat-label">Active Employees</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{balances.length}</div>
          <div className="stat-label">Leave Balances</div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1.5rem' }}>Leave Balance Summary</h3>
        <div className="card-grid">
          {stats.map(stat => (
            <div 
              key={stat.type} 
              className="stat-card"
              onClick={() => handleBalanceCardClick(stat.type)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <span className={getLeaveTypeBadgeClass(stat.type)}>
                  {stat.type}
                </span>
              </div>
              <div className="stat-value">{stat.totalRemaining}</div>
              <div className="stat-label">Days Remaining</div>
              <div style={{ fontSize: '0.875rem', color: 'var(--color-gray-500)', marginTop: '0.5rem' }}>
                {stat.totalUsed} used of {stat.totalEntitlement} total
              </div>
            </div>
          ))}
        </div>
      </div>

      {pendingRequests.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Recent Pending Requests</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>Days</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.slice(0, 5).map(request => (
                  <tr key={request.id}>
                    <td>{request.employee_name}</td>
                    <td>
                      <span className={getLeaveTypeBadgeClass(request.leave_type)}>
                        {request.leave_type}
                      </span>
                    </td>
                    <td>{request.start_date}</td>
                    <td>{request.days_count}</td>
                    <td>
                      <span className="badge badge-pending">{request.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pendingRequests.length > 5 && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => navigate('/leave-requests')}>
                View All Requests
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}