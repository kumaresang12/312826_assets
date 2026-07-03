import { useState, useEffect } from 'react'
import { run_compliance_check, get_compliance_check } from '../api-client'
import type { ComplianceCheckResponse } from '../types'

export default function RunPage() {
  const [result, setResult] = useState<ComplianceCheckResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRunCheck = async (checkId: string) => {
    try {
      setLoading(true)
      const response = await run_compliance_check(checkId)
      setResult(response)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Running compliance check...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Run Compliance Check</h1>
        <p className="page-subtitle">Execute compliance validation</p>
      </div>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Check Result</h3>
          </div>
          <div className="grid grid-cols-2">
            <div>
              <strong>Name:</strong> {result.name}
            </div>
            <div>
              <strong>Status:</strong> 
              <span className={`pill pill-${
                result.status === 'PASSING' ? 'green' :
                result.status === 'FAILING' ? 'red' :
                result.status === 'WARNING' ? 'yellow' : 'gray'
              }`}>
                {result.status}
              </span>
            </div>
            <div>
              <strong>Framework:</strong> {result.framework}
            </div>
            <div>
              <strong>Control ID:</strong> {result.control_id}
            </div>
            <div>
              <strong>Last Run:</strong> {result.last_run_at ? new Date(result.last_run_at).toLocaleString() : 'Never'}
            </div>
            <div>
              <strong>Enabled:</strong> {result.enabled ? 'Yes' : 'No'}
            </div>
          </div>
          
          {result.last_result && (
            <div style={{ marginTop: '1rem' }}>
              <strong>Result:</strong>
              <pre style={{ background: 'var(--background)', padding: '1rem', borderRadius: 'var(--radius)', marginTop: '0.5rem' }}>
                {result.last_result}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}