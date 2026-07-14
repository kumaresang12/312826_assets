import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, create_payment, get_students } from '../api-client'
import type { Payment, PaymentsListParams, CreatePaymentRequest, Student } from '../types'
import { PAYMENT_TYPE_OPTIONS, PAYMENT_STATUS_OPTIONS } from '../types'

interface PaymentWithStudent extends Payment {
  student?: Student;
}

function PaymentsPage() {
  const navigate = useNavigate()
  const [payments, setPayments] = useState<PaymentWithStudent[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  
  const [filters, setFilters] = useState<PaymentsListParams>({
    status: [],
    payment_type: [],
    page: 1,
    page_size: 20
  })
  
  const [createForm, setCreateForm] = useState<CreatePaymentRequest>({
    student_id: '',
    amount: 0,
    payment_type: 'enrollment_deposit'
  })

  const loadPayments = async (params: PaymentsListParams = filters) => {
    try {
      setLoading(true)
      const [paymentsResponse, studentsResponse] = await Promise.all([
        get_payments(params),
        get_students({ page: 1, page_size: 1000 })
      ])
      
      const paymentsWithStudents = paymentsResponse.items.map(payment => ({
        ...payment,
        student: studentsResponse.items.find(s => s.id === payment.student_id)
      }))
      
      setPayments(paymentsWithStudents)
      setStudents(studentsResponse.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPayments(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPayment = await create_payment(createForm)
      const student = students.find(s => s.id === newPayment.student_id)
      setPayments([{ ...newPayment, student }, ...payments])
      setShowCreateModal(false)
      setCreateForm({ student_id: '', amount: 0, payment_type: 'enrollment_deposit' })
      setToast('Payment created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const newStatusFilter = checked 
      ? [...(filters.status || []), status]
      : (filters.status || []).filter(s => s !== status)
    
    setFilters({ ...filters, status: newStatusFilter, page: 1 })
  }

  const handleTypeFilterChange = (type: string, checked: boolean) => {
    const newTypeFilter = checked 
      ? [...(filters.payment_type || []), type]
      : (filters.payment_type || []).filter(t => t !== type)
    
    setFilters({ ...filters, payment_type: newTypeFilter, page: 1 })
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray'
      case 'processing': return 'badge-yellow'
      case 'completed': return 'badge-green'
      case 'failed': return 'badge-red'
      case 'refunded': return 'badge-orange'
      default: return 'badge-gray'
    }
  }

  const columns: Column<PaymentWithStudent>[] = [
    { key: 'payment_number', header: 'Payment #' },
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
      key: 'amount',
      header: 'Amount',
      render: (value, row) => (
        <div>
          <div>${Number(value)}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {String(row.payment_type).replace('_', ' ')}
          </div>
        </div>
      )
    },
    { key: 'payment_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value)}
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
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {PAYMENT_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>
        <div className="filter-group">
          <label className="filter-label">Payment Type</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {PAYMENT_TYPE_OPTIONS.map(type => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={(filters.payment_type || []).includes(type)}
                  onChange={(e) => handleTypeFilterChange(type, e.target.checked)}
                />
                {type.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadPayments(filters)}
        >
          Refresh
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Payment
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Payments</h3>
        </div>
        <div className="card-content">
          <DataTable
            data={payments}
            columns={columns}
            loading={loading}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Payment</h3>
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
                  <label className="form-label required">Amount</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={createForm.amount}
                    onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Payment Type</label>
                  <select
                    className="select"
                    required
                    value={createForm.payment_type}
                    onChange={(e) => setCreateForm({ ...createForm, payment_type: e.target.value as any })}
                  >
                    {PAYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <input
                    className="input"
                    type="text"
                    value={createForm.payment_method || ''}
                    onChange={(e) => setCreateForm({ ...createForm, payment_method: e.target.value })}
                    placeholder="e.g., Credit Card, Bank Transfer"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Payment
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

export default PaymentsPage