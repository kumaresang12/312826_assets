import { useState, useEffect } from 'react';
import { get_memory, update_memory, clear_memory } from '../api-client';
import type { MemoryResponse } from '../types';

export default function MemoryPage() {
  const [memory, setMemory] = useState<MemoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadMemory = async () => {
    setLoading(true);
    try {
      const m = await get_memory();
      setMemory(m);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemory();
  }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleOperation = async (operation: 'add' | 'subtract' | 'set') => {
    const val = parseFloat(inputValue);
    if (isNaN(val)) {
      setToast('Please enter a valid number');
      return;
    }
    try {
      const m = await update_memory({ operation, value: val });
      setMemory(m);
      setInputValue('');
      setToast(`Memory ${operation === 'add' ? 'added' : operation === 'subtract' ? 'subtracted' : 'set'}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleClear = async () => {
    try {
      await clear_memory();
      setMemory(null);
      setToast('Memory cleared');
      loadMemory();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Memory</h1>
        <p className="page-subtitle">Manage calculator memory</p>
      </div>
      <div className="card" style={{ maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 14, color: 'var(--color-text-muted)', marginBottom: 8 }}>
            Current Memory Value
          </div>
          <div style={{ fontSize: 48, fontWeight: 700, color: memory?.has_value ? 'var(--color-primary)' : 'var(--color-text-muted)' }}>
            {memory?.has_value ? memory.value.toLocaleString() : '0'}
          </div>
          {memory?.has_value && (
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 8 }}>
              Last updated: {new Date(memory.updated_at).toLocaleString()}
            </div>
          )}
        </div>
        <div className="form-group">
          <label className="form-label">Value</label>
          <input
            type="number"
            className="form-input"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            placeholder="Enter a number"
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
          <button className="btn btn-primary" onClick={() => handleOperation('add')}>
            M+ Add
          </button>
          <button className="btn btn-secondary" onClick={() => handleOperation('subtract')}>
            M- Subtract
          </button>
          <button className="btn btn-secondary" onClick={() => handleOperation('set')}>
            MS Set
          </button>
          <button className="btn btn-danger" onClick={handleClear}>
            MC Clear
          </button>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}