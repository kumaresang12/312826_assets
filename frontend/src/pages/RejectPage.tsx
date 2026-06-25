import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_audit_log } from '../api-client';
import type { AuditLog, EntityType, Action } from '../types';
export default function AuditLogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [log, setLog] = useState<AuditLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_audit_log(id);
        setLog(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString();
  const getActionPill = (action: Action) => {
    const map: Record<Action, string> = { CREATE: 'pill-green', UPDATE: 'pill-blue', DELETE: 'pill-red', APPROVE: 'pill-green', REJECT: 'pill-red', TRIGGER: 'pill-purple' };
    return <span className={`pill ${map[action]}`}>{action}</span>;
  };
  const getEntityPill = (entity: EntityType) => {
    const map: Record<EntityType, string> = { SYNC_JOB: 'pill-blue', EXCEPTION: 'pill-orange', PRODUCT: 'pill-teal', INVENTORY: 'pill-purple' };
    return <span className={`pill ${map[entity]}`}>{entity.replace('_', ' ')}</span>;
  };
  const renderJson = (obj: Record<string, unknown> | null) => {
    if (!obj) return '-';
    return (
      <pre style={{ background: 'var(--bg)', padding: '0.75rem', borderRadius: 'var(--radius)', fontSize: '0.8125rem', overflow: 'auto', maxHeight: '200px' }}>
        {JSON.stringify(obj, null, 2)}
      </pre>
    );
  };
  if (loading) {
    return <div className="loading-spinner"><div className="spinner" /></div>;
  }
  if (error || !log) {
    return <div className="empty-state"><p>{error || 'Audit log not found'}</p><button className="btn btn-secondary" onClick={() => navigate('/audit-logs')}>Back to Audit Logs</button></div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Audit Log Details</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{log.id}</span></div>
            <div className="detail-item"><span className="detail-label">Entity Type</span><span className="detail-value">{getEntityPill(log.entity_type)}</span></div>
            <div className="detail-item"><span className="detail-label">Action</span><span className="detail-value">{getActionPill(log.action)}</span></div>
            <div className="detail-item"><span className="detail-label">Entity ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{log.entity_id}</span></div>
            <div className="detail-item"><span className="detail-label">Performed By</span><span className="detail-value">{log.performed_by}</span></div>
            <div className="detail-item"><span className="detail-label">IP Address</span><span className="detail-value">{log.ip_address || '-'}</span></div>
            <div className="detail-item"><span className="detail-label">Timestamp</span><span className="detail-value">{formatDate(log.created_at)}</span></div>
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-item"><span className="detail-label">Old Values</span>{renderJson(log.old_values)}</div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-item"><span className="detail-label">New Values</span>{renderJson(log.new_values)}</div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/audit-logs')}>Back</button>
          </div>
        </div>
      </div>
    </div>
  );
}