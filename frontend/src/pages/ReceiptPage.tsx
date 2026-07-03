import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_procurement_order, download_receipt } from '../api-client'
import type { ProcurementOrderResponse } from '../types'

function ReceiptPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<ProcurementOrderResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    const loadOrder = async () => {
      setLoading(true)
      try {
        const data = await get_procurement_order(id)
        setOrder(data)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadOrder()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleDownload = async () => {
    if (!id) return
    setDownloading(true)
    try {
      const blob = await download_receipt(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `receipt-${order?.order_number || id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      setToast('Receipt downloaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Loading order details...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="empty-state">
        <p>Order not found</p>
        <button className="btn btn-primary" onClick={() => navigate('/orders')}>
          Back to Orders
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Download Receipt</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Order Summary</h2>
        </div>
        <div className="card-content">
          <div style={{ marginBottom: '2rem' }}>
            <p><strong>Order Number:</strong> {order.order_number}</p>
            <p><strong>Crop Type:</strong> {order.crop_type}</p>
            <p><strong>Farmer:</strong> {order.farmer_name}</p>
            <p><strong>Quantity:</strong> {order.quantity_requested.toLocaleString('en-IN')} kg</p>
            <p><strong>Price per kg:</strong> ₹{order.offered_price_per_kg.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p><strong>Total Amount:</strong> ₹{order.total_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <p><strong>Status:</strong> 
              <span className={`pill pill-${order.status}`}>
                {order.status}
              </span>
            </p>
            <p><strong>Payment Status:</strong> 
              <span className={`pill pill-${order.payment_status}`}>
                {order.payment_status}
              </span>
            </p>
            {order.delivery_location && (
              <p><strong>Delivery Location:</strong> {order.delivery_location}</p>
            )}
            {order.delivery_date && (
              <p><strong>Delivery Date:</strong> {new Date(order.delivery_date).toLocaleDateString('en-IN')}</p>
            )}
          </div>

          {order.status === 'paid' && (
            <button
              className="btn btn-primary"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? 'Downloading...' : 'Download PDF Receipt'}
            </button>
          )}

          {order.status !== 'paid' && (
            <div style={{ color: 'var(--gray-600)' }}>
              Receipt is only available for paid orders.
              Current status: {order.status}
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default ReceiptPage