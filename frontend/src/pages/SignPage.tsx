import { useState } from 'react'
import { initiate_signature } from '../api-client'

function SignPage() {
  const [documentId, setDocumentId] = useState('')
  const [signerEmail, setSignerEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!documentId.trim() || !signerEmail.trim()) return

    setLoading(true)
    setError(null)
    setResult(null)
    
    try {
      const response = await initiate_signature(documentId.trim(), { signer_email: signerEmail })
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
        <h1 className="page-title">Document E-Signature</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Initiate Document Signature</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label required">Document ID</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter document ID"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label required">Signer Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter signer's email address"
                value={signerEmail}
                onChange={(e) => setSignerEmail(e.target.value)}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={loading || !documentId.trim() || !signerEmail.trim()}
            >
              {loading ? 'Initiating...' : 'Initiate Signature'}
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
                <h3 className="card-title">Signature Process Initiated</h3>
              </div>
              <div className="card-body">
                <p><strong>Signature ID:</strong> {result.signature_id}</p>
                <p><strong>Signature URL:</strong></p>
                <div style={{ 
                  backgroundColor: '#f9fafb', 
                  padding: '12px', 
                  borderRadius: '6px',
                  wordBreak: 'break-all',
                  fontSize: '14px',
                  marginBottom: '16px'
                }}>
                  {result.signature_url}
                </div>
                <button 
                  className="btn btn-primary"
                  onClick={() => window.open(result.signature_url, '_blank')}
                >
                  Open Signature Portal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SignPage