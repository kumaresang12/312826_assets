import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_pipeline, update_pipeline, trigger_pipeline, list_builds } from '../api-client';
import type { PipelineResponse, PipelineUpdate, BuildResponse, TriggerBuildInput } from '../types';
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return '< 1m';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s}s`;
}
export default function TriggerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null);
  const [builds, setBuilds] = useState<BuildResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<PipelineUpdate>({});
  const [triggerForm, setTriggerForm] = useState<TriggerBuildInput>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [p, b] = await Promise.all([get_pipeline(id), list_builds({ pipeline_id: id, page_size: 10 })]);
        setPipeline(p);
        setBuilds(b.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!pipeline) return;
    setEditForm({
      name: pipeline.name,
      description: pipeline.description || '',
      repository_url: pipeline.repository_url,
      branch: pipeline.branch,
      build_command: pipeline.build_command,
      test_command: pipeline.test_command,
      environment_id: pipeline.environment_id || undefined,
      auto_deploy: pipeline.auto_deploy,
      status: pipeline.status === 'active' || pipeline.status === 'inactive' ? pipeline.status : 'active'
    });
    setShowEditModal(true);
  };
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_pipeline(id, editForm);
      setPipeline(updated);
      setShowEditModal(false);
      setToast('Pipeline updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setTriggering(true);
    try {
      const build = await trigger_pipeline(id, triggerForm);
      setShowTriggerModal(false);
      navigate(`/builds/${build.id}`);
    } catch (e) { setToast((e as Error).message); }
    finally { setTriggering(false); }
  };
  const buildColumns: Column<BuildResponse>[] = [
    { key: 'build_number', header: '#' },
    { key: 'branch', header: 'Branch' },
    { key: 'commit_sha', header: 'Commit', render: v => v ? <span className="commit-sha" title={String(v)}>{String(v).slice(0, 7)}</span> : '-' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'duration_seconds', header: 'Duration', render: v => formatDuration(v as number | null) },
    { key: 'created_at', header: 'Started', render: v => new Date(String(v)).toLocaleString() }
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (!pipeline) return <div className="empty-state"><div className="empty-state-title">Pipeline not found</div></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{pipeline.name}</h1>
          <p className="detail-subtitle">{pipeline.repository_url}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={() => { setTriggerForm({ branch: pipeline.branch }); setShowTriggerModal(true); }}>Trigger Build</button>
        </div>
      </div>
      <div className="detail-card">
        <div className="detail-grid">
          <div className="detail-item"><label>Status</label><span className={`pill pill-${pipeline.status}`}>{pipeline.status}</span></div>
          <div className="detail-item"><label>Branch</label><span>{pipeline.branch}</span></div>
          <div className="detail-item"><label>Environment</label><span>{pipeline.environment_name || '-'}</span></div>
          <div className="detail-item"><label>Auto Deploy</label><span>{pipeline.auto_deploy ? 'Yes' : 'No'}</span></div>
          <div className="detail-item"><label>Build Command</label><span>{pipeline.build_command || '-'}</span></div>
          <div className="detail-item"><label>Test Command</label><span>{pipeline.test_command || '-'}</span></div>
          <div className="detail-item"><label>Last Run</label><span>{pipeline.last_run_at ? new Date(pipeline.last_run_at).toLocaleString() : '-'}</span></div>
          <div className="detail-item"><label>Last Build</label><span>{pipeline.last_build_status ? <span className={`pill pill-${pipeline.last_build_status}`}>{pipeline.last_build_status}</span> : '-'}</span></div>
        </div>
        {pipeline.description && <p style={{ marginTop: '1rem', color: 'var(--text-secondary)' }}>{pipeline.description}</p>}
      </div>
      <div className="detail-card">
        <h2 className="detail-section-title">Build History</h2>
        <DataTable data={builds} columns={buildColumns} keyField="id" actions={(row) => (
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/builds/${row.id}`)}>View</button>
        )} />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Pipeline</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Repository URL</label>
                  <input className="form-input" value={editForm.repository_url || ''} onChange={e => setEditForm(f => ({ ...f, repository_url: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <input className="form-input" value={editForm.branch || ''} onChange={e => setEditForm(f => ({ ...f, branch: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Build Command</label>
                  <input className="form-input" value={editForm.build_command || ''} onChange={e => setEditForm(f => ({ ...f, build_command: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Command</label>
                  <input className="form-input" value={editForm.test_command || ''} onChange={e => setEditForm(f => ({ ...f, test_command: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={editForm.auto_deploy || false} onChange={e => setEditForm(f => ({ ...f, auto_deploy: e.target.checked }))} />
                    Auto Deploy
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as 'active' | 'inactive' }))}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showTriggerModal && (
        <div className="modal-overlay" onClick={() => setShowTriggerModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Trigger Build</h2>
              <button className="modal-close" onClick={() => setShowTriggerModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleTrigger}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Branch</label>
                  <input className="form-input" value={triggerForm.branch || ''} onChange={e => setTriggerForm(f => ({ ...f, branch: e.target.value }))} placeholder={pipeline.branch} />
                </div>
                <div className="form-group">
                  <label className="form-label">Commit SHA (optional)</label>
                  <input className="form-input" value={triggerForm.commit_sha || ''} onChange={e => setTriggerForm(f => ({ ...f, commit_sha: e.target.value }))} placeholder="Leave empty for latest" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTriggerModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={triggering}>{triggering ? 'Triggering...' : 'Trigger'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}