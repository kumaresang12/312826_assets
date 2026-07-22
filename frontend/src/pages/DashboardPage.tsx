import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_expenses, get_groups, create_expense } from '../api-client'
import type { ExpenseResponse, GroupResponse, CreateExpenseRequest } from '../types'

function DashboardPage() {
  const navigate = useNavigate()
  const [recentExpenses, setRecentExpenses] = useState<ExpenseResponse[]>([])
  const [groups, setGroups] = useState<GroupResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [quickAddForm, setQuickAddForm] = useState<CreateExpenseRequest>({
    amount: 0,
    description: '',
    category_id: '',
    expense_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash'
  })

  useEffect(() => {
    loadDashboardData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [expensesRes, groupsRes] = await Promise.all([
        get_expenses({ page_size: 5, sort_by: 'date', order: 'desc' }),
        get_groups()
      ])
      setRecentExpenses(expensesRes.data)
      setGroups(groupsRes)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_expense(quickAddForm)
      setToast('Expense added successfully')
      setShowQuickAdd(false)
      setQuickAddForm({
        amount: 0,
        description: '',
        category_id: '',
        expense_date: new Date().toISOString().split('T')[0],
        payment_method: 'cash'
      })
      loadDashboardData()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of your expenses and groups</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{recentExpenses.length}</div>
          <div className="stat-label">Recent Expenses</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{groups.length}</div>
          <div className="stat-label">Active Groups</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            ${recentExpenses.reduce((sum, exp) => sum + exp.amount, 0).toFixed(2)}
          </div>
          <div className="stat-label">Recent Total</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Expenses</h2>
          </div>
          <div className="card-content">
            {recentExpenses.length === 0 ? (
              <div className="empty-state">
                <h3>No expenses yet</h3>
                <button className="btn btn-primary" onClick={() => setShowQuickAdd(true)}>
                  Add Expense
                </button>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '1rem' }}>
                  {recentExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.75rem 0',
                        borderBottom: '1px solid var(--border-light)',
                        cursor: 'pointer'
                      }}
                      onClick={() => navigate(`/expenses/${expense.id}`)}
                    >
                      <div>
                        <div style={{ fontWeight: '500' }}>{expense.description}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                          {expense.category.name} • {expense.expense_date}
                        </div>
                      </div>
                      <div style={{ fontWeight: '600' }}>${expense.amount}</div>
                    </div>
                  ))}
                </div>
                <button className="btn btn-secondary" onClick={() => navigate('/expenses')}>
                  View All Expenses
                </button>
              </>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Actions</h2>
          </div>
          <div className="card-content">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button className="btn btn-primary" onClick={() => setShowQuickAdd(true)}>
                Quick Add Expense
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/expenses')}>
                View All Expenses
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/groups')}>
                Manage Groups
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/settlements')}>
                View Settlements
              </button>
            </div>
          </div>
        </div>
      </div>

      {showQuickAdd && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Quick Add Expense</h3>
              <button className="modal-close" onClick={() => setShowQuickAdd(false)}>×</button>
            </div>
            <form onSubmit={handleQuickAdd}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-input"
                    value={quickAddForm.amount || ''}
                    onChange={(e) => setQuickAddForm({...quickAddForm, amount: Number(e.target.value)})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={quickAddForm.description}
                    onChange={(e) => setQuickAddForm({...quickAddForm, description: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={quickAddForm.expense_date}
                    onChange={(e) => setQuickAddForm({...quickAddForm, expense_date: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowQuickAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Add Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}

export default DashboardPage