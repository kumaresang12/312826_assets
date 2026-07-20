import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_loans, return_loan } from '../api-client'
import type { LoanResponse, LoanListParams } from '../types'

export default function ReturnPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [returning, setReturning] = useState<string | null>(null)
  const [filters, setFilters] = useState<LoanListParams>({ status: 'active' })
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })

  useEffect(() => {
    loadLoans(filters)
  }, [filters])

  const loadLoans = async (params: LoanListParams) => {
    try {
      setLoading(true)
      const response = await get_loans(params)
      setLoans(response.loans)
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleReturn = async (id: string) => {
    try {
      setReturning(id)
      const returned = await return_loan(id)
      setLoans(loans.map(loan => loan.id === id ? returned : loan))
      setToast('Book returned successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setReturning(null)
    }
  }

  const columns: Column<LoanResponse>[] = [
    { key: 'member_name', header: 'Member' },
    { key: 'book_title', header: 'Book Title' },
    { key: 'book_author', header: 'Author' },
    { key: 'checkout_date', header: 'Checkout Date' },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value, row) => (
        <span className={row.is_overdue ? 'status-overdue' : ''}>
          {String(value)}
          {row.is_overdue && ` (${row.days_overdue} days overdue)`}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'active' && (
            <button 
              onClick={() => handleReturn(row.id)} 
              disabled={returning === row.id}
              className="btn btn-sm btn-success"
            >
              {returning === row.id ? 'Returning...' : 'Return Book'}
            </button>
          )}
          {row.status === 'returned' && (
            <span className="status-pill status-returned">Returned</span>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Return Books</h1>
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as 'active' | 'returned' | 'overdue' || undefined, page: 1 })}
        >
          <option value="">All Loans</option>
          <option value="active">Active</option>
          <option value="returned">Returned</option>
          <option value="overdue">Overdue</option>
        </select>
        <label className="filter-input" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            checked={filters.overdue || false}
            onChange={(e) => setFilters({ ...filters, overdue: e.target.checked || undefined, page: 1 })}
          />
          Overdue Only
        </label>
      </div>

      {loading && <div className="loading">Loading loans...</div>}
      {error && <div className="toast error">{error}</div>}
      
      <DataTable data={loans} columns={columns} />

      <div className="pagination">
        <button 
          onClick={() => setFilters({ ...filters, page: Math.max(1, pagination.page - 1) })}
          disabled={pagination.page <= 1}
          className="btn btn-secondary"
        >
          Previous
        </button>
        <span className="pagination-info">
          Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
        </span>
        <button 
          onClick={() => setFilters({ ...filters, page: Math.min(pagination.total_pages, pagination.page + 1) })}
          disabled={pagination.page >= pagination.total_pages}
          className="btn btn-secondary"
        >
          Next
        </button>
      </div>

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}