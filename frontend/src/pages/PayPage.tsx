import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_fines, pay_fine, get_members } from '../api-client'
import type { FineResponse, FineListParams, MemberResponse, PayFineRequest, PAYMENT_METHOD_OPTIONS } from '../types'

export default function PayPage() {
  const [fines, setFines] = useState<FineResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [selectedFine, setSelectedFine] = useState<FineResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<FineListParams>({ status: 'unpaid' })
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })
  const [members, setMembers] = useState<MemberResponse[]>([])
  const [memberSearch, setMemberSearch] = useState('')
  const [paying, setPaying] = useState<string | null>(null)

  const [form, setForm] = useState<PayFineRequest>({
    payment_method: 'cash',
    amount: 0,
    notes: '',
  })

  useEffect(() => {
    loadFines(filters)
  }, [filters])

  useEffect(() => {
    loadMembers()
  }, [])

  const loadFines = async (params: FineListParams) => {
    try {
      setLoading(true)
      const response = await get_fines(params)
      setFines(response.fines)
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

  const loadMembers = async () => {
    try {
      const response = await get_members({ page_size: 100 })
      setMembers(response.members)
    } catch (err) {
      console.error('Failed to load members:', err)
    }
  }

  const handlePayFine = (fine: FineResponse) => {
    setSelectedFine(fine)
    setForm({
      payment_method: 'cash',
      amount: fine.amount,
      notes: '',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFine) return

    try {
      setSubmitting(true)
      const updated = await pay_fine(selectedFine.id, form)
      setFines(fines.map(fine => fine.id === selectedFine.id ? updated : fine))
      setToast('Fine paid successfully')
      setShowModal(false)
      setSelectedFine(null)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const filteredMembers = members.filter(member =>
    `${member.first_name} ${member.last_name} ${member.email} ${member.membership_id}`
      .toLowerCase()
      .includes(memberSearch.toLowerCase())
  )

  const columns: Column<FineResponse>[] = [
    { key: 'member_name', header: 'Member' },
    { key: 'book_title', header: 'Book Title' },
    { 
      key: 'fine_type', 
      header: 'Fine Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1),
    },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`,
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
    { key: 'created_date', header: 'Created Date' },
    { key: 'due_date', header: 'Due Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'unpaid' && (
            <button 
              onClick={() => handlePayFine(row)} 
              disabled={paying === row.id}
              className="btn btn-sm btn-success"
            >
              {paying === row.id ? 'Processing...' : 'Pay Fine'}
            </button>
          )}
          {row.status === 'paid' && (
            <span className="status-pill status-paid">Paid</span>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pay Fines</h1>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search members..."
          className="filter-input"
          value={memberSearch}
          onChange={(e) => {
            setMemberSearch(e.target.value)
            const member = filteredMembers.find(m => 
              `${m.first_name} ${m.last_name} (${m.membership_id})`.includes(e.target.value)
            )
            if (member) {
              setFilters({ ...filters, member_id: member.id, page: 1 })
            } else if (!e.target.value) {
              setFilters({ ...filters, member_id: undefined, page: 1 })
            }
          }}
        />
        {memberSearch && filteredMembers.length > 0 && (
          <select
            className="filter-select"
            value={filters.member_id || ''}
            onChange={(e) => {
              const memberId = e.target.value
              setFilters({ ...filters, member_id: memberId || undefined, page: 1 })
              const member = members.find(m => m.id === memberId)
              if (member) {
                setMemberSearch(`${member.first_name} ${member.last_name} (${member.membership_id})`)
              }
            }}
          >
            <option value="">Select Member</option>
            {filteredMembers.slice(0, 10).map(member => (
              <option key={member.id} value={member.id}>
                {member.first_name} {member.last_name} ({member.membership_id})
              </option>
            ))}
          </select>
        )}
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as 'unpaid' | 'paid' | 'waived' || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="waived">Waived</option>
        </select>
      </div>

      {loading && <div className="loading">Loading fines...</div>}
      {error && <div className="toast error">{error}</div>}
      
      <DataTable data={fines} columns={columns} />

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

      {showModal && selectedFine && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Pay Fine</h2>
              <button onClick={() => setShowModal(false)} className="close-btn">&times;</button>
            </div>
            <div className="card" style={{ marginBottom: '1rem' }}>
              <p><strong>Member:</strong> {selectedFine.member_name}</p>
              <p><strong>Book:</strong> {selectedFine.book_title}</p>
              <p><strong>Fine Type:</strong> {selectedFine.fine_type}</p>
              <p><strong>Amount:</strong> ${selectedFine.amount.toFixed(2)}</p>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select
                  required
                  className="form-select"
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value as typeof PAYMENT_METHOD_OPTIONS[number] })}
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="check">Check</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  value={form.amount}
                  readOnly
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Processing...' : 'Process Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}