import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_payment_receipt } from '../api-client'
import type { PaymentReceiptResponse } from '../types'
export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [receipt, setReceipt] = useState<PaymentReceiptResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const data = await get_payment_receipt(id)
        setReceipt(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!receipt) return <div className="error">Receipt not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Payment Receipt</h1>
      </div>
      <div className="card receipt">
        <h2>Receipt #{receipt.receipt_number}</h2>
        <p><strong>Payment ID:</strong> {receipt.payment_id}</p>
        <p><strong>EMI Installment ID:</strong> {receipt.emi_installment_id}</p>
        <p><strong>Amount:</strong> ₹{receipt.amount.toLocaleString()}</p>
        <p><strong>Date:</strong> {new Date(receipt.payment_date).toLocaleDateString()}</p>
        <p><strong>Method:</strong> {receipt.payment_mode}</p>
        <button className="btn btn-primary" onClick={() => window.print()}>Print Receipt</button>
      </div>
    </div>
  )
}