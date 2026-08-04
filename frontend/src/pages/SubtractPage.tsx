import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { memory_subtract } from '../api-client'

export default function SubtractPage() {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!value) return
    
    setLoading(true)
    setError(null)
    
    try {
      const response = await memory_subtract({ value: Number(value) })
      setResult(`Memory updated: ${response.value}`)
      setTimeout(() => navigate('/memory'), 2000)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Subtract from Memory</h1>
        <p className="page-subtitle">Subtract a value from calculator memory</p>
      </div>

      {error && <div className="error-state">{error}</div>}
      {result && <div className="toast success">{result}</div>}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Value to Subtract</label>
            <input
              type="number"
              step="any"
              className="form-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button type="submit" className="btn btn-warning" disabled={loading}>
              {loading ? <span className="spinner"></span> : 'Subtract from Memory (M-)'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/memory')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}