import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { delete_user_account } from '../api-client'

export default function DeletePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState('')

  const handleDelete = async () => {
    if (confirmation !== 'DELETE') {
      setError('Please type "DELETE" to confirm account deletion')
      return
    }

    if (!window.confirm('Are you absolutely sure you want to delete your account? This action cannot be undone.')) {
      return
    }

    setLoading(true)
    setError(null)
    
    try {
      await delete_user_account()
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      navigate('/login')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Delete Account</h1>
        <p className="page-subtitle">Permanently delete your account and all data</p>
      </div>

      {error && <div className="error-state">{error}</div>}

      <div className="card">
        <div style={{ padding: '1rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '2rem' }}>
          <h3 style={{ color: 'var(--error)', marginBottom: '0.5rem' }}>⚠️ Warning</h3>
          <p style={{ color: 'var(--error)' }}>
            This action will permanently delete your account and all associated data including:
          </p>
          <ul style={{ color: 'var(--error)', marginLeft: '1.5rem', marginTop: '0.5rem' }}>
            <li>All calculation history</li>
            <li>Memory values</li>
            <li>Profile information</li>
            <li>Account access</li>
          </ul>
          <p style={{ color: 'var(--error)', marginTop: '0.5rem', fontWeight: '600' }}>
            This action cannot be undone!
          </p>
        </div>

        <div className="form-group">
          <label className="form-label">
            Type "DELETE" to confirm account deletion
          </label>
          <input
            type="text"
            className="form-input"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder="Type DELETE here"
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            className="btn btn-danger"
            onClick={handleDelete}
            disabled={loading || confirmation !== 'DELETE'}
          >
            {loading ? <span className="spinner"></span> : 'Delete Account Permanently'}
          </button>
          
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/profile')}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}