import { useState, useEffect } from 'react'
import { get_calculator_state } from '../api-client'
import type { CalculatorState } from '../types'

export default function StatePage() {
  const [state, setState] = useState<CalculatorState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadState()
  }, [])

  const loadState = async () => {
    try {
      const response = await get_calculator_state()
      setState(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading-state"><span className="spinner"></span> Loading state...</div>
  }

  if (error) {
    return <div className="error-state">{error}</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Calculator State</h1>
        <p className="page-subtitle">Current calculator state and memory</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">State Information</h2>
        </div>
        
        {state && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div className="card">
              <h3>Display</h3>
              <div style={{ fontSize: '2rem', fontFamily: 'monospace', textAlign: 'center', padding: '1rem', background: '#000', color: '#fff', borderRadius: '4px' }}>
                {state.display}
              </div>
            </div>
            
            <div className="card">
              <h3>Memory Value</h3>
              <div style={{ fontSize: '1.5rem', textAlign: 'center', padding: '1rem' }}>
                {state.memory_value}
              </div>
            </div>
            
            <div className="card">
              <h3>Memory Status</h3>
              <div style={{ fontSize: '1.5rem', textAlign: 'center', padding: '1rem' }}>
                {state.has_memory ? (
                  <span style={{ color: 'var(--success)' }}>Active</span>
                ) : (
                  <span style={{ color: 'var(--text-secondary)' }}>Empty</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}