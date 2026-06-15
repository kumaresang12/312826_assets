import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_payments, record_payment } from '../api-client'
import type { PaymentResponse, PaymentListParams, RecordPaymentRequest } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function PaymentsPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<PaymentListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<RecordPaymentRequest>({ loan_id: '', amount: 0, payment_mode: 'bank_transfer' })
  const [submitting, setSubmitting] = useState(false)
  const loadData = async () => {
    setLoading(true)
    try {
      const res = await list_payments(filters)
      setData(res.items || [])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData() }, [filters])
  const handleCreate = async () => {
    setSubmitting(true)
    try {
      await record_payment(form)
      setShowModal(false)
      setForm({ loan_id: '', amount: 0, payment_mode: 'bank_transfer' })
      loadData()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  const columns: Column<PaymentResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'emi_installment_id', header: 'EMI Installment ID' },
    { key: 'amount', header: 'Amount', render: v => `₹${Number(v).toLocaleString()}` },
    { key: 'payment_mode', header: 'Method' },
    { key: 'status', header: 'Status' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/payments/${row.id}`)}>Receipt</button>
    )}
  ]
  return (
    <div className="page">
      <div className="page-header">
        <h1>Payments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Record Payment</button>
      </div>
      <div className="filters">
        <input type="text" placeholder="Search by EMI installment ID" onChange={e => setFilters({ ...filters, emi_installment_id: e.target.value || undefined })} />
        <select onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as PaymentListParams['status'] })}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="reversed">Reversed</option>
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && data.length === 0 && <div className="empty">No payments found.</div>}
      {!loading && !error && data.length > 0 && <DataTable data={data} columns={columns} />}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Record Payment</h2>
            <div className="form-group">
              <label>Loan ID *</label>
              <input type="text" value={form.loan_id} onChange={e => setForm({ ...form, loan_id: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Amount *</label>
              <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label>Payment Mode</label>
              <select value={form.payment_mode} onChange={e => setForm({ ...form, payment_mode: e.target.value as RecordPaymentRequest['payment_mode'] })}>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Recording...' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}