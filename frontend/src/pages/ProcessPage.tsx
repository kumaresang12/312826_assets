import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_disbursement, process_disbursement } from '../api-client'
import type { DisbursementResponse } from '../types'
export default function ProcessPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [disbursement, setDisbursement] = useState<DisbursementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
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
  const handleProcess = async () => {
    if (!id) return
    setProcessing(true)
    try {
      await process_disbursement(id)
      navigate('/disbursements')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setProcessing(false)
    }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!disbursement) return <div className="error">Disbursement not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Process Disbursement</h1>
      </div>
      <div className="card">
        <p><strong>ID:</strong> {disbursement.id}</p>
        <p><strong>Loan Application ID:</strong> {disbursement.loan_application_id}</p>
        <p><strong>Amount:</strong> ₹{disbursement.amount.toLocaleString()}</p>
        <p><strong>Status:</strong> {disbursement.status}</p>
        <button className="btn btn-primary" onClick={handleProcess} disabled={processing || disbursement.status !== 'pending'}>
          {processing ? 'Processing...' : 'Process Disbursement'}
        </button>
      </div>
    </div>
  )
}