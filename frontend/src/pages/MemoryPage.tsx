import { useState, useEffect } from 'react'
import { get_memory_value, memory_add, memory_subtract, memory_clear } from '../api-client'
import type { MemoryResponse } from '../types'

export default function MemoryPage() {
  const [memory, setMemory] = useState<MemoryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadMemory()
  }, [])

  const loadMemory = async () => {
    try {
      const response = await get_memory_value()
      setMemory(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleMemoryAdd = async () => {
    if (!inputValue) return
    setActionLoading('add')
    try {
      const response = await memory_add({ value: Number(inputValue) })
      setMemory(response)
      setInputValue('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleMemorySubtract = async () => {
    if (!inputValue) return
    setActionLoading('subtract')
    try {
      const response = await memory_subtract({ value: Number(inputValue) })
      setMemory(response)
      setInputValue('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleMemoryClear = async () => {
    setActionLoading('clear')
    try {
      const response = await memory_clear()
      setMemory(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return <div className="loading-state"><span className="spinner"></span> Loading memory...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Memory Management</h1>
        <p className="page-subtitle">Manage calculator memory operations</p>
      </div>

      {error && <div className="error-state">{error}</div>}

      {memory && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Current Memory</h2>
          </div>
          
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '3rem', fontFamily: 'monospace', margin: '1rem 0' }}>
              {memory.value}
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>
              Status: {memory.has_memory ? 'Active' : 'Empty'}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Value to Add/Subtract</label>
            <input
              type="number"
              className="form-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter a number"
            />
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
            <button
              className="btn btn-success"
              onClick={handleMemoryAdd}
              disabled={!inputValue || actionLoading !== null}
            >
              {actionLoading === 'add' ? <span className="spinner"></span> : 'M+'}
            </button>
            
            <button
              className="btn btn-warning"
              onClick={handleMemorySubtract}
              disabled={!inputValue || actionLoading !== null}
            >
              {actionLoading === 'subtract' ? <span className="spinner"></span> : 'M-'}
            </button>
            
            <button
              className="btn btn-danger"
              onClick={handleMemoryClear}
              disabled={actionLoading !== null}
            >
              {actionLoading === 'clear' ? <span className="spinner"></span> : 'MC'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}