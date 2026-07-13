import { useState, useEffect } from 'react'
import { get_billing_accounts, get_charges, create_charge, get_invoices, create_invoice, get_payments, create_payment } from '../api-client'
import type { BillingAccount, BillingAccountListParams, Charge, ChargeCreateRequest, Invoice, InvoiceCreateRequest, Payment, PaymentCreateRequest } from '../types'
import { BILLING_STATUS_OPTIONS, CHARGE_TYPE_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function BillingAccountsPage() {
  const [accounts, setAccounts] = useState<BillingAccount[]>([])
  const [charges, setCharges] = useState<Charge[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<BillingAccount | null>(null)
  const [filters, setFilters] = useState<BillingAccountListParams>({})
  const [showChargeModal, setShowChargeModal] = useState(false)
  const [showInvoiceModal, setShowInvoiceModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [chargeForm, setChargeForm] = useState<ChargeCreateRequest>({
    charge_type: 'room',
    amount: 0,
    description: '',
    applied_date: new Date().toISOString().split('T')[0],
  })
  const [invoiceForm, setInvoiceForm] = useState<InvoiceCreateRequest>({
    billing_account_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    charge_ids: [],
  })
  const [paymentForm, setPaymentForm] = useState<PaymentCreateRequest>({
    billing_account_id: '',
    amount: 0,
    payment_method: 'card',
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadAccounts = async (params: BillingAccountListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_billing_accounts(params)
      setAccounts(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadAccountDetails = async (account: BillingAccount) => {
    try {
      const [chargesRes, invoicesRes, paymentsRes] = await Promise.all([
        get_charges(account.id),
        get_invoices({ billing_account_id: account.id }),
        get_payments({ billing_account_id: account.id }),
      ])
      setCharges(chargesRes.items)
      setInvoices(invoicesRes.items)
      setPayments(paymentsRes.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadAccounts(filters)
  }, [filters])

  useEffect(() => {
    if (selectedAccount) {
      loadAccountDetails(selectedAccount)
    }
  }, [selectedAccount])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    const timer = setTimeout(() => {
      setFilters({ ...filters, guest_id: value || undefined })
    }, 300)
    setSearchDebounce(timer)
  }

  const handleCreateCharge = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAccount) return
    setActionLoading('charge')
    try {
      const newCharge = await create_charge(selectedAccount.id, chargeForm)
      setCharges([...charges, newCharge])
      setShowChargeModal(false)
      setChargeForm({
        charge_type: 'room',
        amount: 0,
        description: '',
        applied_date: new Date().toISOString().split('T')[0],
      })
      setToast('Charge added successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('invoice')
    try {
      const newInvoice = await create_invoice(invoiceForm)
      setInvoices([...invoices, newInvoice])
      setShowInvoiceModal(false)
      setInvoiceForm({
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

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('payment')
    try {
      const newPayment = await create_payment(paymentForm)
      setPayments([...payments, newPayment])
      setShowPaymentModal(false)
      setPaymentForm({
        billing_account_id: '',
        amount: 0,
        payment_method: 'card',
      })
      setToast('Payment processed successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const openChargeModal = (account: BillingAccount) => {
    setSelectedAccount(account)
    setChargeForm({ ...chargeForm })
    setShowChargeModal(true)
  }

  const openInvoiceModal = (account: BillingAccount) => {
    setSelectedAccount(account)
    setInvoiceForm({ ...invoiceForm, billing_account_id: account.id })
    setShowInvoiceModal(true)
  }

  const openPaymentModal = (account: BillingAccount) => {
    setSelectedAccount(account)
    setPaymentForm({ ...paymentForm, billing_account_id: account.id })
    setShowPaymentModal(true)
  }

  const accountColumns: Column<BillingAccount>[] = [
    { key: 'guest_id', header: 'Guest ID' },
    { key: 'account_type', header: 'Type' },
    { 
      key: 'current_balance', 
      header: 'Balance',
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
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, account) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button 
            className="btn btn-primary btn-sm"
            onClick={() => setSelectedAccount(account)}
          >
            View
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openChargeModal(account)}
          >
            Add Charge
          </button>
          <button 
            className="btn btn-warning btn-sm"
            onClick={() => openInvoiceModal(account)}
          >
            Invoice
          </button>
          <button 
            className="btn btn-success btn-sm"
            onClick={() => openPaymentModal(account)}
          >
            Payment
          </button>
        </div>
      )
    }
  ]

  const chargeColumns: Column<Charge>[] = [
    { 
      key: 'applied_date', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'charge_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'description', header: 'Description' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => <span className="currency">${Number(value).toFixed(2)}</span>
    },
    { key: 'reference', header: 'Reference' }
  ]

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Billing</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Guest Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by guest ID..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Account Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
          >
            <option value="">All</option>
            {BILLING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ marginBottom: '16px' }}>Billing Accounts</h2>
        <DataTable
          data={accounts}
          columns={accountColumns}
          loading={loading}
          emptyMessage="No billing accounts found"
        />
      </div>

      {selectedAccount && (
        <div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <div style={{ padding: '24px' }}>
              <h3 style={{ marginBottom: '16px' }}>Account Details</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div>
                  <strong>Guest ID:</strong> {selectedAccount.guest_id}
                </div>
                <div>
                  <strong>Type:</strong> {selectedAccount.account_type}
                </div>
                <div>
                  <strong>Balance:</strong> <span className="currency">${selectedAccount.current_balance.toFixed(2)}</span>
                </div>
                <div>
                  <strong>Status:</strong> 
                  <span className={`status-pill status-${selectedAccount.status}`} style={{ marginLeft: '8px' }}>
                    {selectedAccount.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '32px' }}>
            <h3 style={{ marginBottom: '16px' }}>Charges</h3>
            <DataTable
              data={charges}
              columns={chargeColumns}
              emptyMessage="No charges found"
            />
          </div>
        </div>
      )}

      {showChargeModal && selectedAccount && (
        <div className="modal-overlay" onClick={() => setShowChargeModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Charge</h2>
            </div>
            <form onSubmit={handleCreateCharge}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Charge Type *</label>
                  <select
                    className="form-input"
                    value={chargeForm.charge_type}
                    onChange={(e) => setChargeForm({ ...chargeForm, charge_type: e.target.value as any })}
                    required
                  >
                    {CHARGE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={chargeForm.amount}
                    onChange={(e) => setChargeForm({ ...chargeForm, amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={chargeForm.description}
                    onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Applied Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={chargeForm.applied_date}
                    onChange={(e) => setChargeForm({ ...chargeForm, applied_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    value={chargeForm.reference || ''}
                    onChange={(e) => setChargeForm({ ...chargeForm, reference: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowChargeModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={actionLoading === 'charge'}
                >
                  {actionLoading === 'charge' ? 'Adding...' : 'Add Charge'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPaymentModal && selectedAccount && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Process Payment</h2>
            </div>
            <form onSubmit={handleCreatePayment}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select
                    className="form-input"
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })}
                    required
                  >
                    {PAYMENT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowPaymentModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={actionLoading === 'payment'}
                >
                  {actionLoading === 'payment' ? 'Processing...' : 'Process Payment'}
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