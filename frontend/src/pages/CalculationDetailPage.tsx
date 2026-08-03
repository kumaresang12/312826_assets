import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { get_calculation, delete_calculation } from '../api-client';
import type { CalculationResponse, Operation } from '../types';
export default function CalculationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [calculation, setCalculation] = useState<CalculationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    if (id) {
      loadCalculation();
    }
  }, [id]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadCalculation = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_calculation(id!);
      setCalculation(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this calculation?')) return;
    setDeleting(true);
    try {
      await delete_calculation(id!);
      showToast('Calculation deleted', 'success');
      setTimeout(() => navigate('/history'), 500);
    } catch (e) {
      showToast((e as Error).message, 'error');
      setDeleting(false);
    }
  };
  const getOpClass = (op: Operation) => `op-pill op-${op}`;
  if (loading) {
    return (
      <div>
        <Link to="/history" className="back-link">← Back to History</Link>
        <div className="loading"><div className="spinner"></div></div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <Link to="/history" className="back-link">← Back to History</Link>
        <div className="card">
          <div className="card-body">
            <div className="empty-state" style={{ color: 'var(--danger)' }}>{error}</div>
          </div>
        </div>
      </div>
    );
  }
  if (!calculation) {
    return (
      <div>
        <Link to="/history" className="back-link">← Back to History</Link>
        <div className="card">
          <div className="card-body">
            <div className="empty-state">Calculation not found</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div>
      <Link to="/history" className="back-link">← Back to History</Link>
      <div className="page-header">
        <h1 className="page-title">Calculation Details</h1>
        <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Expression</div>
              <div className="detail-value" style={{ fontSize: '1.25rem' }}>{calculation.expression}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Result</div>
              <div
                className="detail-value"
                style={{ fontSize: '1.5rem', color: calculation.is_error ? 'var(--danger)' : 'var(--success)' }}
              >
                {calculation.is_error ? 'Error' : calculation.result}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Operation</div>
              <div className="detail-value">
                <span className={getOpClass(calculation.operation)}>{calculation.operation}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Operand 1</div>
              <div className="detail-value">{calculation.operand1}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Operand 2</div>
              <div className="detail-value">{calculation.operand2}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(calculation.created_at).toLocaleString()}</div>
            </div>
            {calculation.is_error && calculation.error_message && (
              <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
                <div className="detail-label">Error Message</div>
                <div className="detail-value" style={{ color: 'var(--danger)' }}>{calculation.error_message}</div>
              </div>
            )}
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {calculation.id}
              </div>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}