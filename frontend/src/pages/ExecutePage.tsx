import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, update_pipeline, execute_pipeline, list_transformation_rules, list_executions, create_transformation_rule } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { SYNC_MODE_OPTIONS, RULE_TYPE_OPTIONS } from '../types';
import type { Pipeline, PipelineUpdate, TransformationRule, TransformationRuleCreate, Execution, SyncMode, RuleType } from '../types';
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [rules, setRules] = useState<TransformationRule[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [editForm, setEditForm] = useState<PipelineUpdate>({});
  const [ruleForm, setRuleForm] = useState<TransformationRuleCreate>({ pipeline_id: id || '', name: '', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: null, is_active: true, execution_order: 0 });
  const [executing, setExecuting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, r, e] = await Promise.all([
          get_pipeline(id),
          list_transformation_rules({ pipeline_id: id }),
          list_executions({ pipeline_id: id, page_size: 10 }),
        ]);
        setPipeline(p);
        setRules(r.items);
        setExecutions(e.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatSourceType = (t: string) => t === 'sql_server' ? 'SQL Server' : 'Oracle';
  const formatSyncMode = (m: string) => m === 'full' ? 'Full Sync' : m === 'incremental' ? 'Incremental' : 'Dual Write';
  const getStatusPill = (s: string) => {
    const colors: Record<string, string> = { active: 'pill-green', paused: 'pill-yellow', error: 'pill-red', completed: 'pill-blue', running: 'pill-blue', failed: 'pill-red', cancelled: 'pill-gray' };
    return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
  };
  const handleExecute = async () => {
    if (!id) return;
    setExecuting(true);
    try {
      const ex = await execute_pipeline(id);
      showToast('Execution started');
      setExecutions(prev => [ex, ...prev].slice(0, 10));
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setExecuting(false);
    }
  };
  const openEdit = () => {
    if (!pipeline) return;
    setEditForm({ name: pipeline.name, description: pipeline.description, source_connection_string: pipeline.source_connection_string, status: pipeline.status === 'active' || pipeline.status === 'paused' ? pipeline.status : 'paused', sync_mode: pipeline.sync_mode, schedule_cron: pipeline.schedule_cron });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_pipeline(id, editForm);
      setPipeline(updated);
      setShowEditModal(false);
      showToast('Pipeline updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleCreateRule = async () => {
    try {
      const newRule = await create_transformation_rule({ ...ruleForm, pipeline_id: id || '' });
      setRules(prev => [...prev, newRule]);
      setShowRuleModal(false);
      setRuleForm({ pipeline_id: id || '', name: '', rule_type: 'field_mapping', source_field: '', target_field: '', transformation_expression: null, is_active: true, execution_order: 0 });
      showToast('Rule created');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const ruleColumns: Column<TransformationRule>[] = [
    { key: 'name', header: 'Name' },
    { key: 'rule_type', header: 'Type' },
    { key: 'source_field', header: 'Source Field' },
    { key: 'target_field', header: 'Target Field' },
    { key: 'is_active', header: 'Active', render: v => v ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span> },
    { key: 'execution_order', header: 'Order' },
  ];
  const execColumns: Column<Execution>[] = [
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'started_at', header: 'Started', render: v => new Date(String(v)).toLocaleString() },
    { key: 'duration_seconds', header: 'Duration', render: v => v !== null ? `${v}s` : '-' },
    { key: 'records_processed', header: 'Records', render: v => Number(v).toLocaleString() },
    { key: 'records_failed', header: 'Failed', render: v => Number(v).toLocaleString() },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!pipeline) return null;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 8 }}>← Back</button>
          <h1 className="detail-title">{pipeline.name}</h1>
        </div>
        <div className="actions">
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={handleExecute} disabled={executing}>{executing ? 'Starting...' : 'Run Pipeline'}</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(pipeline.status)}</div></div>
          <div className="detail-item"><div className="detail-label">Source Type</div><div className="detail-value">{formatSourceType(pipeline.source_type)}</div></div>
          <div className="detail-item"><div className="detail-label">Target Collection</div><div className="detail-value">{pipeline.target_collection}</div></div>
          <div className="detail-item"><div className="detail-label">Sync Mode</div><div className="detail-value">{formatSyncMode(pipeline.sync_mode)}</div></div>
          <div className="detail-item"><div className="detail-label">Records Synced</div><div className="detail-value">{pipeline.records_synced.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Error Count</div><div className="detail-value">{pipeline.error_count}</div></div>
          <div className="detail-item"><div className="detail-label">Last Run</div><div className="detail-value">{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Schedule</div><div className="detail-value">{pipeline.schedule_cron || '-'}</div></div>
        </div>
        {pipeline.description && <div className="detail-item"><div className="detail-label">Description</div><div className="detail-value">{pipeline.description}</div></div>}
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 className="section-title" style={{ margin: 0 }}>Transformation Rules</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowRuleModal(true)}>+ Add Rule</button>
        </div>
        <DataTable data={rules} columns={ruleColumns} />
      </div>
      <div className="card">
        <h2 className="section-title">Recent Executions</h2>
        <DataTable data={executions} columns={execColumns} onRowClick={row => navigate(`/executions/${row.id}`)} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Connection String</label><input className="form-input" value={editForm.source_connection_string || ''} onChange={e => setEditForm(f => ({ ...f, source_connection_string: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || 'paused'} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as 'active' | 'paused' }))}><option value="active">active</option><option value="paused">paused</option></select></div>
              <div className="form-group"><label className="form-label">Sync Mode</label><select className="form-select" value={editForm.sync_mode || 'full'} onChange={e => setEditForm(f => ({ ...f, sync_mode: e.target.value as SyncMode }))}>{SYNC_MODE_OPTIONS.map(m => <option key={m} value={m}>{formatSyncMode(m)}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Schedule (Cron)</label><input className="form-input" value={editForm.schedule_cron || ''} onChange={e => setEditForm(f => ({ ...f, schedule_cron: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {showRuleModal && (
        <div className="modal-overlay" onClick={() => setShowRuleModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Transformation Rule</h2><button className="icon-btn" onClick={() => setShowRuleModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={ruleForm.name} onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Rule Type *</label><select className="form-select" value={ruleForm.rule_type} onChange={e => setRuleForm(f => ({ ...f, rule_type: e.target.value as RuleType }))}>{RULE_TYPE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Source Field *</label><input className="form-input" value={ruleForm.source_field} onChange={e => setRuleForm(f => ({ ...f, source_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Target Field *</label><input className="form-input" value={ruleForm.target_field} onChange={e => setRuleForm(f => ({ ...f, target_field: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Expression</label><textarea className="form-textarea" value={ruleForm.transformation_expression || ''} onChange={e => setRuleForm(f => ({ ...f, transformation_expression: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Order</label><input className="form-input" type="number" value={ruleForm.execution_order} onChange={e => setRuleForm(f => ({ ...f, execution_order: Number(e.target.value) }))} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={ruleForm.is_active} onChange={e => setRuleForm(f => ({ ...f, is_active: e.target.checked }))} /><label>Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRuleModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateRule} disabled={!ruleForm.name || !ruleForm.source_field || !ruleForm.target_field}>Create</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}