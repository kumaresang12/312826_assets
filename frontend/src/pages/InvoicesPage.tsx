import { useState, useEffect } from 'react'
import { get_invoices, create_invoice, send_invoice } from '../api-client'
import type { Invoice, InvoiceListParams, InvoiceCreateRequest, SendInvoiceRequest } from '../types'
import { INVOICE_STATUS_OPTIONS, DELIVERY_METHOD_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<InvoiceListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showSendModal, setShowSendModal] = useState(false)
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  const [createForm, setCreateForm] = useState<InvoiceCreateRequest>({
    billing_account_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    charge_ids: [],
  })
  const [sendForm, setSendForm] = useState<SendInvoiceRequest>({
    delivery_method: 'email',
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadInvoices = async (params: InvoiceListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_invoices(params)
      setInvoices(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInvoices(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('create')
    try {
      const newInvoice = await create_invoice(createForm)
      setInvoices([...invoices, newInvoice])
      setShowCreateModal(false)
      setCreateForm({
        billing_account_id: '',
        invoice_date: new Date().toISOString().split('T')[0],
        charge_ids: [],
      })
      setToast('Invoice created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedInvoice) return
    setActionLoading('send')
    try {
      await send_invoice(selectedInvoice.id, sendForm)
      setInvoices(invoices.map(inv => 
        inv.id === selectedInvoice.id 
          ? { ...inv, status: 'sent' as const }
          : inv
      ))
      setShowSendModal(false)
      setSelectedInvoice(null)
      setSendForm({ delivery_method: 'email' })
      setToast('Invoice sent successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const openSendModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice)
    setShowSendModal(true)
  }

  const columns: Column<Invoice>[] = [
    { key: 'invoice_number', header: 'Invoice Number' },
    { 
      key: 'invoice_date', 
      header: 'Invoice Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'total_amount', 
      header: 'Total Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    },
    { 
      key: 'paid_amount', 
      header: 'Paid Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, invoice) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          {invoice.status === 'draft' && (
            <button 
              className="btn btn-primary btn-sm"
              onClick={() => openSendModal(invoice)}
            >
              Send
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Invoices</h1>
        <div className="page-actions">
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Create Invoice
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {INVOICE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Billing Account ID</label>
          <input
            type="text"
            className="input"
            placeholder="Filter by account ID..."
            value={filters.billing_account_id || ''}
            onChange={(e) => setFilters({ ...filters, billing_account_id: e.target.value || undefined })}
          />
        </div>
      </div>

      <DataTable
        data={invoices}
        columns={columns}
        loading={loading}
        emptyMessage="No invoices found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Invoice</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Billing Account ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.billing_account_id}
                    onChange={(e) => setCreateForm({ ...createForm, billing_account_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Invoice Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.invoice_date}
                    onChange={(e) => setCreateForm({ ...createForm, invoice_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.due_date || ''}
                    onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Charge IDs (comma separated) *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="charge-id-1, charge-id-2, ..."
                    onChange={(e) => {
                      const ids = e.target.value.split(',').map(id => id.trim()).filter(Boolean)
                      setCreateForm({ ...createForm, charge_ids: ids })
                    }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={actionLoading === 'create'}
                >
                  {actionLoading === 'create' ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSendModal && selectedInvoice && (
        <div className="modal-overlay" onClick={() => setShowSendModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Send Invoice</h2>
            </div>
            <form onSubmit={handleSendSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Delivery Method *</label>
                  <select
                    className="form-input"
                    value={sendForm.delivery_method}
                    onChange={(e) => setSendForm({ ...sendForm, delivery_method: e.target.value as any })}
                    required
                  >
                    {DELIVERY_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={sendForm.email || ''}
                    onChange={(e) => setSendForm({ ...sendForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={sendForm.phone || ''}
                    onChange={(e) => setSendForm({ ...sendForm, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowSendModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={actionLoading === 'send'}
                >
                  {actionLoading === 'send' ? 'Sending...' : 'Send Invoice'}
                </button>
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