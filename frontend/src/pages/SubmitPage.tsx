import { useState } from 'react'
import { submit_application } from '../api-client'

function SubmitPage() {
  const [applicationId, setApplicationId] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applicationId.trim()) return

    setLoading(true)
    setError(null)
    setResult(null)
    
    try {
      const response = await submit_application(applicationId.trim())
      setResult(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Submit Application</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Submit Application for Review</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label required">Application ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter application ID"
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                required
              />
            </div>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !applicationId.trim()}
            >
              {loading ? 'Submitting...' : 'Submit Application'}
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
                <h3 className="card-title">Submission Result</h3>
              </div>
              <div className="card-body">
                <p><strong>Application #:</strong> {result.application_number}</p>
                <p><strong>Status:</strong> <span className={`status-pill status-${result.status}`}>{result.status}</span></p>
                <p><strong>Submitted:</strong> {new Date(result.updated_at).toLocaleString()}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SubmitPage