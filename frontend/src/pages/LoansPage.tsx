import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_loans, create_loan, get_members, get_books } from '../api-client'
import type { LoanResponse, LoanRequest, LoanListParams, MemberResponse, BookResponse, LOAN_STATUS_OPTIONS } from '../types'

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<LoanListParams>({})
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 })

  const [members, setMembers] = useState<MemberResponse[]>([])
  const [books, setBooks] = useState<BookResponse[]>([])
  const [memberSearch, setMemberSearch] = useState('')
  const [bookSearch, setBookSearch] = useState('')

  const [form, setForm] = useState<LoanRequest>({
    member_id: '',
    book_id: '',
    notes: '',
  })

  useEffect(() => {
    loadLoans(filters)
  }, [filters])

  useEffect(() => {
    loadMembers()
    loadBooks()
  }, [])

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

  const loadMembers = async () => {
    try {
      const response = await get_members({ page_size: 100 })
      setMembers(response.members)
    } catch (err) {
      console.error('Failed to load members:', err)
    }
  }

  const loadBooks = async () => {
    try {
      const response = await get_books({ page_size: 100 })
      setBooks(response.books)
    } catch (err) {
      console.error('Failed to load books:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      const created = await create_loan(form)
      setLoans([...loans, created])
      setToast('Loan created successfully')
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setForm({
      member_id: '',
      book_id: '',
      notes: '',
    })
    setMemberSearch('')
    setBookSearch('')
  }

  const filteredMembers = members.filter(member =>
    `${member.first_name} ${member.last_name} ${member.email} ${member.membership_id}`
      .toLowerCase()
      .includes(memberSearch.toLowerCase())
  )

  const filteredBooks = books.filter(book =>
    `${book.title} ${book.author} ${book.isbn}`
      .toLowerCase()
      .includes(bookSearch.toLowerCase())
  )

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
      key: 'return_date', 
      header: 'Return Date',
      render: (value) => value || '-',
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Check Out Book
        </button>
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value as typeof LOAN_STATUS_OPTIONS[number] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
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

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Check Out Book</h2>
              <button onClick={() => setShowModal(false)} className="close-btn">&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Member *</label>
                <input
                  type="text"
                  placeholder="Search members..."
                  className="form-input"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                />
                {memberSearch && (
                  <select
                    size={5}
                    className="form-select"
                    value={form.member_id}
                    onChange={(e) => {
                      setForm({ ...form, member_id: e.target.value })
                      const member = members.find(m => m.id === e.target.value)
                      if (member) {
                        setMemberSearch(`${member.first_name} ${member.last_name} (${member.membership_id})`)
                      }
                    }}
                  >
                    {filteredMembers.slice(0, 10).map(member => (
                      <option key={member.id} value={member.id}>
                        {member.first_name} {member.last_name} ({member.membership_id})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Book *</label>
                <input
                  type="text"
                  placeholder="Search books..."
                  className="form-input"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                />
                {bookSearch && (
                  <select
                    size={5}
                    className="form-select"
                    value={form.book_id}
                    onChange={(e) => {
                      setForm({ ...form, book_id: e.target.value })
                      const book = books.find(b => b.id === e.target.value)
                      if (book) {
                        setBookSearch(`${book.title} by ${book.author}`)
                      }
                    }}
                  >
                    {filteredBooks.slice(0, 10).map(book => (
                      <option key={book.id} value={book.id}>
                        {book.title} by {book.author} (Available: {book.available_copies})
                      </option>
                    ))}
                  </select>
                )}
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
                <button type="submit" disabled={submitting || !form.member_id || !form.book_id} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Check Out'}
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