import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, list_validation_results } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Execution, ValidationResult } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<Execution | null>(null);
  const [validations, setValidations] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [ex, val] = await Promise.all([
          get_execution(id),
          list_validation_results({ execution_id: id }),
        ]);
        setExecution(ex);
        setValidations(val.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this execution?')) return;
    setCancelling(true);
    try {
      const updated = await cancel_execution(id);
      setExecution(updated);
      showToast('Execution cancelled');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setCancelling(false);
    }
  };
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { running: 'pill-blue', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray', passed: 'pill-green', warning: 'pill-yellow' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const formatDuration = (sec: number | null) => {
    if (sec === null) return '-';
    if (sec >= 60) return `${Math.floor(sec / 60)}m ${sec % 60}s`;
    return `${sec}s`;
  };
  const valColumns: Column<ValidationResult>[] = [
    { key: 'validation_type', header: 'Type' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'source_value', header: 'Source Value' },
    { key: 'target_value', header: 'Target Value' },
    { key: 'validated_at', header: 'Validated', render: v => new Date(String(v)).toLocaleString() },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!execution) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 8 }}>← Back</button>
          <h1 className="detail-title">Execution Details</h1>
        </div>
        {execution.status === 'running' && (
          <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel Execution'}</button>
        )}
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Pipeline</div><div className="detail-value">{execution.pipeline_name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(execution.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{new Date(execution.started_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Ended</div><div className="detail-value">{execution.ended_at ? new Date(execution.ended_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{formatDuration(execution.duration_seconds)}</div></div>
          <div className="detail-item"><div className="detail-label">Records Processed</div><div className="detail-value">{execution.records_processed.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Records Failed</div><div className="detail-value">{execution.records_failed.toLocaleString()}</div></div>
        </div>
        {execution.error_message && (
          <div className="detail-item" style={{ marginTop: 16 }}>
            <div className="detail-label">Error Message</div>
            <div className="detail-value" style={{ color: 'var(--danger)' }}>{execution.error_message}</div>
          </div>
        )}
      </div>
      <div className="card">
        <h2 className="section-title">Validation Results</h2>
        <DataTable data={validations} columns={valColumns} />
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}