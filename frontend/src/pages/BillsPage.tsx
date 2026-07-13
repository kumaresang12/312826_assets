import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_bills, 
  create_bill, 
  update_bill, 
  pay_bill,
  get_appointments
} from '../api-client'
import type { 
  BillResponse, 
  BillCreate, 
  BillUpdate, 
  BillListParams,
  BillStatus,
  PaymentCreate,
  PaymentMethod,
  AppointmentResponse
} from '../types'
import { BILL_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function BillsPage() {
  const [bills, setBills] = useState<BillResponse[]>([])
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [editingBill, setEditingBill] = useState<BillResponse | null>(null)
  const [payingBill, setPayingBill] = useState<BillResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<BillListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)

  const [createForm, setCreateForm] = useState<BillCreate>({
    appointment_id: '',
    patient_name: '',
    patient_phone: '',
    consultation_fee: 0,
    additional_charges: 0,
    discount: 0,
    notes: ''
  })

  const [editForm, setEditForm] = useState<BillUpdate | null>(null)

  const [paymentForm, setPaymentForm] = useState<PaymentCreate>({
    amount: 0,
    payment_method: 'cash',
    reference_number: '',
    notes: ''
  })

  const loadBills = async (params: BillListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_bills(params)
      setBills(response.data)
      setTotal(response.total)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadAppointments = async () => {
    try {
      const response = await get_appointments({ page_size: 100 })
      setAppointments(response.data)
    } catch (e) {
      console.error('Failed to load appointments:', e)
    }
  }

  useEffect(() => {
    loadBills(filters)
  }, [filters])

  useEffect(() => {
    loadAppointments()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newBill = await create_bill(createForm)
      setBills([...bills, newBill])
      setShowCreateModal(false)
      setCreateForm({
        appointment_id: '',
        patient_name: '',
        patient_phone: '',
        consultation_fee: 0,
        additional_charges: 0,
        discount: 0,
        notes: ''
      })
      setToast('Bill created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBill || !editForm) return
    try {
      const updatedBill = await update_bill(editingBill.id, editForm)
      setBills(bills.map(b => b.id === updatedBill.id ? updatedBill : b))
      setShowEditModal(false)
      setEditingBill(null)
      setEditForm(null)
      setToast('Bill updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payingBill) return
    try {
      const updatedBill = await pay_bill(payingBill.id, paymentForm)
      setBills(bills.map(b => b.id === updatedBill.id ? updatedBill : b))
      setShowPaymentModal(false)
      setPayingBill(null)
      setPaymentForm({
        amount: 0,
        payment_method: 'cash',
        reference_number: '',
        notes: ''
      })
      setToast('Payment processed successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (bill: BillResponse) => {
    setEditingBill(bill)
    setEditForm({
      patient_name: bill.patient_name,
      patient_phone: bill.patient_phone,
      consultation_fee: bill.consultation_fee,
      additional_charges: bill.additional_charges,
      discount: bill.discount,
      notes: bill.notes,
      status: bill.status
    })
    setShowEditModal(true)
  }

  const handlePay = (bill: BillResponse) => {
    setPayingBill(bill)
    setPaymentForm({
      amount: bill.balance_amount,
      payment_method: 'cash',
      reference_number: '',
      notes: ''
    })
    setShowPaymentModal(true)
  }

  const columns: Column<BillResponse>[] = [
    { key: 'bill_number', header: 'Bill #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'appointment_number', header: 'Appointment #' },
    {
      key: 'total_amount',
      header: 'Total Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'paid_amount',
      header: 'Paid Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'balance_amount',
      header: 'Balance Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          {row.status === 'pending' && (
            <button className="btn btn-primary btn-sm" onClick={() => handlePay(row)}>
              Pay
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Create Bill
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage Bills</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => loadBills(filters)}>
            🔄 Refresh
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All</option>
                {BILL_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Patient Name</label>
              <input
                type="text"
                className="input"
                placeholder="Search by patient name"
                value={filters.patient_name || ''}
                onChange={(e) => setFilters({ ...filters, patient_name: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
              />
            </div>
          </div>

          <DataTable data={bills} columns={columns} loading={loading} error={error} />

          <div className="pagination">
            <div className="pagination-info">
              Showing {bills.length} of {total} bills
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Bill</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Appointment *</label>
                  <select
                    className="form-control"
                    required
                    value={createForm.appointment_id}
                    onChange={(e) => setCreateForm({ ...createForm, appointment_id: e.target.value })}
                  >
                    <option value="">Select Appointment</option>
                    {appointments.map(appointment => (
                      <option key={appointment.id} value={appointment.id}>
                        {appointment.appointment_number} - {appointment.patient_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.patient_name}
                    onChange={(e) => setCreateForm({ ...createForm, patient_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={createForm.patient_phone}
                    onChange={(e) => setCreateForm({ ...createForm, patient_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    required
                    value={createForm.consultation_fee}
                    onChange={(e) => setCreateForm({ ...createForm, consultation_fee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Additional Charges</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={createForm.additional_charges}
                    onChange={(e) => setCreateForm({ ...createForm, additional_charges: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={createForm.discount}
                    onChange={(e) => setCreateForm({ ...createForm, discount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={createForm.notes}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                    placeholder="Additional notes"
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Bill
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Bill</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Patient Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.patient_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, patient_name: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editForm.patient_phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, patient_phone: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Consultation Fee</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={editForm.consultation_fee || 0}
                    onChange={(e) => setEditForm({ ...editForm, consultation_fee: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Additional Charges</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={editForm.additional_charges || 0}
                    onChange={(e) => setEditForm({ ...editForm, additional_charges: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Discount</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={editForm.discount || 0}
                    onChange={(e) => setEditForm({ ...editForm, discount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'pending'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as BillStatus })}
                  >
                    {BILL_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Bill
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Process Payment</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handlePaymentSubmit}>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    required
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-control"
                    required
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentMethod })}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reference Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={paymentForm.reference_number || ''}
                    onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={paymentForm.notes || ''}
                    onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value || undefined })}
                    placeholder="Payment notes"
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Process Payment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}