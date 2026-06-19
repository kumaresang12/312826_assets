import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_performance_test, update_performance_test } from '../api-client';
import type { PerformanceTestResponse, PerformanceTestUpdate } from '../types';

export default function PerformanceTestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PerformanceTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<PerformanceTestUpdate>({});
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_performance_test(id);
        setItem(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!item) return;
    setEditForm({
      name: item.name,
      description: item.description,
      concurrent_users: item.concurrent_users,
      duration_seconds: item.duration_seconds,
      target_latency_ms: item.target_latency_ms,
      target_throughput_rps: item.target_throughput_rps
    });
    setShowEditModal(true);
  };

  const handleEdit = async () => {
    if (!id) return;
    setPendingAction('edit');
    try {
      const updated = await update_performance_test(id, editForm);
      setItem(updated);
      setToast({ message: 'Performance test updated', type: 'success' });
      setShowEditModal(false);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const renderTargetMet = (val: boolean | null, label: string) => {
    if (val === true) return <span className="target-met">✓ {label} Met</span>;
    if (val === false) return <span className="target-not-met">✗ {label} Not Met</span>;
    return <span className="target-unknown">— {label} Pending</span>;
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!item) return <div className="empty-state">Not found</div>;

  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">Performance Test: {item.test_number}</h1>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Test Number</div><div className="detail-value">{item.test_number}</div></div>
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{item.name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-pill status-${item.status}`}>{item.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{item.description || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Concurrent Users</div><div className="detail-value">{item.concurrent_users}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{item.duration_seconds} seconds</div></div>
          <div className="detail-item"><div className="detail-label">Target Latency</div><div className="detail-value">{item.target_latency_ms} ms</div></div>
          <div className="detail-item"><div className="detail-label">Target Throughput</div><div className="detail-value">{item.target_throughput_rps} RPS</div></div>
          <div className="detail-item"><div className="detail-label">P50 Latency</div><div className="detail-value">{item.p50_latency_ms?.toFixed(1) ?? '-'} ms</div></div>
          <div className="detail-item"><div className="detail-label">P95 Latency</div><div className="detail-value">{item.p95_latency_ms?.toFixed(1) ?? '-'} ms</div></div>
          <div className="detail-item"><div className="detail-label">P99 Latency</div><div className="detail-value">{item.p99_latency_ms?.toFixed(1) ?? '-'} ms</div></div>
          <div className="detail-item"><div className="detail-label">Throughput</div><div className="detail-value">{item.throughput_rps?.toFixed(1) ?? '-'} RPS</div></div>
          <div className="detail-item"><div className="detail-label">Error Rate</div><div className="detail-value">{item.error_rate_percent?.toFixed(2) ?? '-'}%</div></div>
          <div className="detail-item"><div className="detail-label">Total Requests</div><div className="detail-value">{item.total_requests ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Failed Requests</div><div className="detail-value">{item.failed_requests ?? '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Latency Target</div><div className="detail-value">{renderTargetMet(item.latency_target_met, 'Latency')}</div></div>
          <div className="detail-item"><div className="detail-label">Throughput Target</div><div className="detail-value">{renderTargetMet(item.throughput_target_met, 'Throughput')}</div></div>
          <div className="detail-item"><div className="detail-label">Started At</div><div className="detail-value">{item.started_at ? new Date(item.started_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{item.completed_at ? new Date(item.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Error Message</div><div className="detail-value">{item.error_message || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created At</div><div className="detail-value">{new Date(item.created_at).toLocaleString()}</div></div>
        </div>

        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Performance Test</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Concurrent Users</label>
                <input type="number" className="form-input" value={editForm.concurrent_users ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, concurrent_users: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" value={editForm.duration_seconds ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Latency (ms)</label>
                <input type="number" className="form-input" value={editForm.target_latency_ms ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_latency_ms: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Throughput (RPS)</label>
                <input type="number" className="form-input" value={editForm.target_throughput_rps ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_throughput_rps: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}