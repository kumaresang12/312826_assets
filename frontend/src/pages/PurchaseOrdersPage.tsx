import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_purchase_orders, create_purchase_order, update_purchase_order, get_purchase_requests, get_vendors } from '../api-client'
import type { 
  PurchaseOrderResponse, 
  PurchaseOrderListParams, 
  PurchaseOrderCreate,
  PurchaseOrderUpdate,
  PurchaseRequestResponse,
  VendorResponse,
  PurchaseOrderStatus
} from '../types'
import { PURCHASE_ORDER_STATUS_OPTIONS } from '../types'

function PurchaseOrdersPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [orders, setOrders] = useState<PurchaseOrderResponse[]>([])
  const [approvedRequests, setApprovedRequests] = useState<PurchaseRequestResponse[]>([])
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<PurchaseOrderListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingOrder, setEditingOrder] = useState<PurchaseOrderResponse | null>(null)
  const [form, setForm] = useState<PurchaseOrderCreate>({
    purchase_request_id: '',
    vendor_id: '',
    payment_terms: 'Net 30',
    shipping_address: '',
    special_instructions: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
    loadApprovedRequests()
    loadVendors()
    
    // Check if we have a pre-filled request ID from navigation state
    const state = location.state as { prefilledRequestId?: string } | null
    if (state?.prefilledRequestId) {
      setForm(prev => ({ ...prev, purchase_request_id: state.prefilledRequestId || '' }))
      setShowModal(true)
    }
  }, [location.state])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_purchase_orders(filters)
      setOrders(data.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadApprovedRequests = async () => {
    try {
      const data = await get_purchase_requests({ status: 'approved' })
      setApprovedRequests(data.items)
    } catch (error) {
      console.error('Failed to load approved requests:', error)
    }
  }

  const loadVendors = async () => {
    try {
      const data = await get_vendors({ status: 'active' })
      setVendors(data.items)
    } catch (error) {
      console.error('Failed to load vendors:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newOrder = await create_purchase_order(form)
      setOrders([newOrder, ...orders])
      setShowModal(false)
      resetForm()
      setToast('Purchase order created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingOrder) return
    try {
      const updateData: PurchaseOrderUpdate = {
        payment_terms: form.payment_terms,
        shipping_address: form.shipping_address,
        special_instructions: form.special_instructions
      }
      const updated = await update_purchase_order(editingOrder.id, updateData)
      setOrders(orders.map(o => o.id === updated.id ? updated : o))
      setShowModal(false)
      setEditingOrder(null)
      setToast('Purchase order updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusChange = async (orderId: string, status: PurchaseOrderStatus) => {
    try {
      const updated = await update_purchase_order(orderId, { status })
      setOrders(orders.map(o => o.id === updated.id ? updated : o))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      purchase_request_id: '',
      vendor_id: '',
      payment_terms: 'Net 30',
      shipping_address: '',
      special_instructions: ''
    })
  }

  const openCreateModal = () => {
    setEditingOrder(null)
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (order: PurchaseOrderResponse) => {
    setEditingOrder(order)
    setForm({
      purchase_request_id: order.purchase_request_id,
      vendor_id: order.vendor_id,
      payment_terms: order.payment_terms,
      shipping_address: order.shipping_address,
      special_instructions: order.special_instructions
    })
    setShowModal(true)
  }

  const columns: Column<PurchaseOrderResponse>[] = [
    { key: 'po_number', header: 'PO Number' },
    { 
      key: 'vendor_id', 
      header: 'Vendor',
      render: (value) => {
        const vendor = vendors.find(v => v.id === String(value))
        return vendor ? vendor.name : String(value)
      }
    },
    { 
      key: 'total_amount', 
      header: 'Amount',
      render: (value, row) => <span className="currency">${Number(value).toLocaleString()} {row.currency}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select
          className="select"
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as PurchaseOrderStatus)}
        >
          {PURCHASE_ORDER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'sent_date', 
      header: 'Sent Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    { 
      key: 'delivery_date', 
      header: 'Delivery Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => navigate(`/orders/${row.id}`)} className="btn btn-sm btn-secondary">
            View Details
          </button>
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Purchase Orders</h1>
        <div className="page-actions">
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={openCreateModal} className="btn btn-primary">
            + Create Order
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as PurchaseOrderStatus || undefined})}
          >
            <option value="">All</option>
            {PURCHASE_ORDER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Vendor</label>
          <input 
            type="text"
            className="input"
            placeholder="Search vendor..."
            value={filters.vendor_id || ''}
            onChange={(e) => setFilters({...filters, vendor_id: e.target.value || undefined})}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">PO Number</label>
          <input 
            type="text"
            className="input"
            placeholder="Search PO number..."
            value={filters.po_number || ''}
            onChange={(e) => setFilters({...filters, po_number: e.target.value || undefined})}
          />
        </div>
      </div>

      <DataTable data={orders} columns={columns} loading={loading} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingOrder ? 'Edit Purchase Order' : 'Create Purchase Order'}
              </h2>
            </div>
            <form onSubmit={editingOrder ? handleEdit : handleCreate}>
              <div className="modal-body">
                {!editingOrder && (
                  <>
                    <div className="form-group">
                      <label className="form-label required">Purchase Request</label>
                      <select
                        className="select"
                        value={form.purchase_request_id}
                        onChange={(e) => setForm({...form, purchase_request_id: e.target.value})}
                        required
                      >
                        <option value="">Select approved request</option>
                        {approvedRequests.map(request => (
                          <option key={request.id} value={request.id}>
                            {request.pr_number} - {request.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Vendor</label>
                      <select
                        className="select"
                        value={form.vendor_id}
                        onChange={(e) => setForm({...form, vendor_id: e.target.value})}
                        required
                      >
                        <option value="">Select vendor</option>
                        {vendors.map(vendor => (
                          <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <input
                    type="text"
                    className="input"
                    value={form.payment_terms}
                    onChange={(e) => setForm({...form, payment_terms: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Shipping Address</label>
                  <textarea
                    className="textarea"
                    value={form.shipping_address}
                    onChange={(e) => setForm({...form, shipping_address: e.target.value})}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Instructions</label>
                  <textarea
                    className="textarea"
                    value={form.special_instructions}
                    onChange={(e) => setForm({...form, special_instructions: e.target.value})}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingOrder ? 'Update' : 'Create'}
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

export default PurchaseOrdersPage