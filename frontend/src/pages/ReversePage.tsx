import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_disbursement, reverse_disbursement } from '../api-client'
import type { DisbursementResponse } from '../types'
export default function ReversePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [disbursement, setDisbursement] = useState<DisbursementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const data = await get_disbursement(id)
        setDisbursement(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleReverse = async () => {
    if (!id) return
    setSubmitting(true)
    try {
      await reverse_disbursement(id, { reversal_reason: reason })
      navigate('/disbursements')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!disbursement) return <div className="error">Disbursement not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Reverse Disbursement</h1>
      </div>
      <div className="card">
        <p><strong>ID:</strong> {disbursement.id}</p>
        <p><strong>Amount:</strong> ₹{disbursement.amount.toLocaleString()}</p>
        <div className="form-group">
          <label>Reason for Reversal</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Enter reason" />
        </div>
        <button className="btn btn-danger" onClick={handleReverse} disabled={submitting}>
          {submitting ? 'Reversing...' : 'Reverse'}
        </button>
      </div>
    </div>
  )
}