import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_asset, allocate_asset, get_candidates } from '../api-client'
import type { AssetResponse, CandidateResponse } from '../types'

export default function AllocatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [asset, setAsset] = useState<AssetResponse | null>(null)
  const [candidates, setCandidates] = useState<CandidateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    candidate_id: '',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadAsset()
      loadCandidates()
    }
  }, [id])

  const loadAsset = async () => {
    if (!id) return
    try {
      const assetData = await get_asset(id)
      setAsset(assetData)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCandidates = async () => {
    try {
      const response = await get_candidates()
      setCandidates(response.items)
    } catch (error) {
      console.error('Failed to load candidates:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSubmitting(true)
    try {
      await allocate_asset(id, form)
      setToast('Asset allocated successfully')
      setTimeout(() => navigate('/assets'), 1000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  if (!asset) {
    return <div>Asset not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Allocate Asset</h1>
        <p className="page-description">Assign asset to a candidate</p>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h3>Asset Details</h3>
            <p><strong>Name:</strong> {asset.name}</p>
            <p><strong>Type:</strong> {asset.asset_type}</p>
            <p><strong>Serial Number:</strong> {asset.serial_number}</p>
            <p><strong>Status:</strong> 
              <span className={`status-pill status-${asset.status}`} style={{ marginLeft: '0.5rem' }}>
                {asset.status}
              </span>
            </p>
            {asset.location && <p><strong>Location:</strong> {asset.location}</p>}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Candidate <span className="form-required">*</span></label>
              <select
                className="form-select"
                value={form.candidate_id}
                onChange={(e) => setForm(prev => ({ ...prev, candidate_id: e.target.value }))}
                required
              >
                <option value="">Select candidate...</option>
                {candidates.map(candidate => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.first_name} {candidate.last_name} - {candidate.position}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Allocation Notes</label>
              <textarea
                className="form-textarea"
                value={form.notes}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Add allocation notes..."
              />
            </div>
            <div className="actions">
              <button type="button" onClick={() => navigate('/assets')} className="btn btn-secondary">
                Back
              </button>
              <button type="submit" disabled={submitting || !form.candidate_id || asset.status !== 'available'} className="btn btn-primary">
                {submitting ? 'Allocating...' : 'Allocate Asset'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}