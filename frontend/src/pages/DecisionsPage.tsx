import { useState } from 'react'
import { evaluate_decision } from '../api-client'
import type { DecisionResponse, DecisionRequest } from '../types'

function DecisionsPage() {
  const [form, setForm] = useState<DecisionRequest>({ application_id: '' })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<DecisionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.application_id.trim()) return

    setLoading(true)
    setError(null)
    setResult(null)
    
    try {
      const response = await evaluate_decision(form)
      setResult(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getDecisionColor = (decision: string) => {
    switch (decision) {
      case 'approved': return 'status-approved'
      case 'declined': return 'status-declined'
      case 'manual_review': return 'status-under_review'
      default: return 'status-draft'
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Decision Engine</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Evaluate Loan Application</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label required">Application ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter application ID to evaluate"
                value={form.application_id}
                onChange={(e) => setForm({ application_id: e.target.value })}
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !form.application_id.trim()}
            >
              {loading ? 'Evaluating...' : 'Evaluate Decision'}
            </button>
          </form>

          {error && (
            <div className="error">
              {error}
            </div>
          )}

          {result && (
            <div className="card" style={{ marginTop: '24px' }}>
              <div className="card-header">
                <h3 className="card-title">Decision Result</h3>
              </div>
              <div className="card-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Decision</label>
                    <div>
                      <span className={`status-pill ${getDecisionColor(result.decision)}`}>
                        {result.decision}
                      </span>
                    </div>
                  </div>

                  {result.interest_rate && (
                    <div className="form-group">
                      <label className="form-label">Interest Rate</label>
                      <div>{result.interest_rate.toFixed(2)}%</div>
                    </div>
                  )}

                  {result.approved_amount && (
                    <div className="form-group">
                      <label className="form-label">Approved Amount</label>
                      <div>${result.approved_amount.toLocaleString()}</div>
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">Decision Date</label>
                    <div>{new Date(result.created_at).toLocaleString()}</div>
                  </div>

                  {result.reason_codes.length > 0 && (
                    <div className="form-group">
                      <label className="form-label">Reason Codes</label>
                      <div>
                        {result.reason_codes.map((code, index) => (
                          <span key={index} className="status-pill status-draft" style={{ margin: '2px' }}>
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {Object.keys(result.decision_factors).length > 0 && (
                    <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                      <label className="form-label">Decision Factors</label>
                      <div style={{ backgroundColor: '#f9fafb', padding: '12px', borderRadius: '6px', fontSize: '14px' }}>
                        <pre>{JSON.stringify(result.decision_factors, null, 2)}</pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DecisionsPage