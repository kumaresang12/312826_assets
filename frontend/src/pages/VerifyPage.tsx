import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { IdentityVerification } from '../types'
import { verify_patient_identity } from '../api-client'

export default function VerifyPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<IdentityVerification>({
    legal_name: '',
    date_of_birth: '',
    address_line1: '',
  })

  const handleVerify = async () => {
    if (!id) return
    setLoading(true)
    try {
      const verifyResult = await verify_patient_identity(id, form)
      setResult(verifyResult)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Identity Verification</h1>
        <p className="page-subtitle">3-point verification for patient safety</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Verify Patient Identity</h2>
        </div>
        <div className="card-body">
          {error && <div className="error">{error}</div>}
          
          {!result ? (
            <div>
              <div className="form-group">
                <label className="form-label">Legal Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.legal_name}
                  onChange={(e) => setForm({ ...form, legal_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.address_line1}
                  onChange={(e) => setForm({ ...form, address_line1: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button className="btn btn-secondary" onClick={() => navigate(-1)}>
                  Back
                </button>
                <button 
                  className="btn btn-primary" 
                  onClick={handleVerify}
                  disabled={loading}
                >
                  {loading ? 'Verifying...' : 'Verify Identity'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <h3>Verification Result</h3>
              <p>
                <strong>Verified:</strong> 
                <span className={`badge ${result.verified ? 'badge-success' : 'badge-error'}`}>
                  {result.verified ? 'Yes' : 'No'}
                </span>
              </p>
              <p><strong>Score:</strong> {result.verification_score}/3</p>
              <p><strong>Matched Fields:</strong> {result.matched_fields?.join(', ')}</p>
              <p><strong>Verification ID:</strong> {result.verification_id}</p>
              <button className="btn btn-primary" onClick={() => navigate(-1)}>
                Back to Patients
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}