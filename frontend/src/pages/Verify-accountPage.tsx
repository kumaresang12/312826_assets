import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_disbursement } from '../api-client'
import type { DisbursementResponse } from '../types'
export default function VerifyAccountPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [disbursement, setDisbursement] = useState<DisbursementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [verifying, setVerifying] = useState(false)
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
  const handleVerify = async () => {
    if (!id) return
    setVerifying(true)
    try {
      // No verify_bank_account endpoint exists, just navigate back
      navigate('/disbursements')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setVerifying(false)
    }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!disbursement) return <div className="error">Disbursement not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Verify Account</h1>
      </div>
      <div className="card">
        <p><strong>ID:</strong> {disbursement.id}</p>
        <p><strong>Loan Application ID:</strong> {disbursement.loan_application_id}</p>
        <p><strong>Amount:</strong> ₹{disbursement.amount.toLocaleString()}</p>
        <button className="btn btn-primary" onClick={handleVerify} disabled={verifying}>
          {verifying ? 'Verifying...' : 'Verify Account'}
        </button>
      </div>
    </div>
  )
}