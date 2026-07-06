import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_employee, get_employee_balance } from '../api-client'
import type { EmployeeResponse, LeaveBalanceResponse } from '../types'

export default function BalancePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [employee, setEmployee] = useState<EmployeeResponse | null>(null)
  const [balances, setBalances] = useState<LeaveBalanceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      try {
        setLoading(true)
        const [employeeData, balanceData] = await Promise.all([
          get_employee(id),
          get_employee_balance(id)
        ])
        setEmployee(employeeData)
        setBalances(balanceData)
        setError(null)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="toast toast-error">{error}</div>
      </div>
    )
  }

  if (!employee) {
    return (
      <div className="card">
        <div className="empty-state">Employee not found</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{employee.first_name} {employee.last_name}</h1>
        <p className="page-description">{employee.department} • {employee.role}</p>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>Employee Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <div>
            <div className="form-label">Employee ID</div>
            <div>{employee.employee_id}</div>
          </div>
          <div>
            <div className="form-label">Email</div>
            <div>{employee.email}</div>
          </div>
          <div>
            <div className="form-label">Phone</div>
            <div>{employee.phone || 'Not provided'}</div>
          </div>
          <div>
            <div className="form-label">Manager</div>
            <div>{employee.manager_name || 'None'}</div>
          </div>
          <div>
            <div className="form-label">Hire Date</div>
            <div>{employee.hire_date || 'Not provided'}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>Leave Balances</h3>
        {balances.length === 0 ? (
          <div className="empty-state">No leave balance data available</div>
        ) : (
          <div className="stats-grid">
            {balances.map((balance) => (
              <div key={balance.leave_type} className="stat-card">
                <div className="stat-label">{balance.leave_type.replace('_', ' ')} Leave</div>
                <div className="stat-value">{balance.remaining_days} / {balance.total_days}</div>
                <div style={{ fontSize: '12px', color: 'var(--gray-500)', marginTop: '4px' }}>
                  Used: {balance.used_days} days
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginTop: '24px' }}>
        <button 
          className="button button-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
      </div>
    </div>
  )
}