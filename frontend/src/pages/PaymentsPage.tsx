import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_payments, create_payment, process_payment } from '../api-client'
import type { PaymentResponse, PaymentRequest, PaymentListParams } from '../types'
import { PAYMENT_TYPE_OPTIONS, PAYMENT_STATUS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showProcessModal, setShowProcessModal] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<PaymentResponse | null>(null)
  const [processing, setProcessing] = useState(false)
  const [formData, setFormData] = useState<PaymentRequest>({
    application_id: '',
    payment_type: 'emi',
    amount: 0,
    due_date: '',
    description: ''
  })
  const [processData, setProcessData] = useState({
    stripe_token: '',
    payment_method: 'card' as const
  })
  const [filters, setFilters] = useState<PaymentListParams>({})

  const loadPayments = async (params: PaymentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_payments(params)
      setPayments(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPayments(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (field: keyof PaymentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_payment(formData)
      setToast('Payment created successfully')
      setShowCreateModal(false)
      loadPayments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPayment) return

    try {
      setProcessing(true)
      const result = await process_payment(selectedPayment.id, processData)
      setToast(`Payment ${result.status}`)
      setShowProcessModal(false)
      setSelectedPayment(null)
      loadPayments(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('en-IN')
  }

  const getStatusBadge = (status: string) => {
    const statusClasses: Record<string, string> = {
      pending: 'status-pending',
      completed: 'status-completed',
      failed: 'status-failed',
      refunded: 'status-refunded'
    }
    return (
      <span className={`status-badge ${statusClasses[status] || 'status-pending'}`}>
        {status}
      </span>
    )
  }

  const columns: Column<PaymentResponse>[] = [
    {
      key: 'payment_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'paid_date',
      header: 'Paid Date',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions-cell">
          {row.status === 'pending' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSelectedPayment(row)
                setProcessData({ stripe_token: '', payment_method: 'card' })
                setShowProcessModal(true)
              }}
            >
              Pay Now
            </button>
          )}
          {row.receipt_url && (
            <a
              href={row.receipt_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              Receipt
            </a>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Payments</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setFormData({
              application_id: '',
              payment_type: 'emi',
              amount: 0,
              due_date: '',
              description: ''
            })
            setShowCreateModal(true)
          }}
        >
          + Create Payment
        </button>
      </div>

      <div className="filters-card">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {PAYMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Payment Type</label>
            <select
              className="form-select"
              value={filters.payment_type || ''}
              onChange={(e) => handleFilterChange('payment_type', e.target.value)}
            >
              <option value="">All Types</option>
              {PAYMENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <button
              className="btn btn-secondary"
              onClick={() => loadPayments(filters)}
            >
              {loading ? <span className="loading-spinner"></span> : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast" style={{ background: 'var(--red-500)' }}>
          {error}
        </div>
      )}

      <DataTable data={payments} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Payment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Application ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.application_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, application_id: e.target.value }))}
                    placeholder="Enter application UUID"
                    required
                  />
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Payment Type *</label>
                    <select
                      className="form-select"
                      value={formData.payment_type}
                      onChange={(e) => setFormData(prev => ({ ...prev, payment_type: e.target.value as any }))}
                      required
                    >
                      {PAYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.replace('_', ' ').toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                      min="0.01"
                      step="0.01"
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.due_date || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, due_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    maxLength={500}
                  />
                </div>
              </div>

              <div className="form-actions">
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

      {showProcessModal && selectedPayment && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowProcessModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
              <button className="modal-close" onClick={() => setShowProcessModal(false)}>×</button>
            </div>

            <div style={{ marginBottom: '20px', padding: '16px', backgroundColor: 'var(--gray-50)', borderRadius: '8px' }}>
              <h4>Payment Details</h4>
              <p><strong>Type:</strong> {selectedPayment.payment_type.replace('_', ' ').toUpperCase()}</p>
              <p><strong>Amount:</strong> {formatCurrency(selectedPayment.amount)}</p>
              <p><strong>Description:</strong> {selectedPayment.description || 'N/A'}</p>
            </div>

            <form onSubmit={handleProcess}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Payment Method</label>
                  <select
                    className="form-select"
                    value={processData.payment_method}
                    onChange={(e) => setProcessData(prev => ({ ...prev, payment_method: e.target.value as any }))}
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>
                        {method.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Stripe Token *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={processData.stripe_token}
                    onChange={(e) => setProcessData(prev => ({ ...prev, stripe_token: e.target.value }))}
                    placeholder="Enter Stripe token"
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowProcessModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing}>
                  {processing ? <span className="loading-spinner"></span> : 'Process Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}