import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_pipeline, update_pipeline, execute_pipeline } from '../api-client'
import type { PipelineResponse, PipelineUpdate, PipelineStep } from '../types'
import { PIPELINE_STATUS_OPTIONS } from '../types'
export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [pipeline, setPipeline] = useState<PipelineResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [execModal, setExecModal] = useState(false)
  const [form, setForm] = useState<{ name: string; description: string; schedule: string; steps: string }>({ name: '', description: '', schedule: '', steps: '[]' })
  const [execForm, setExecForm] = useState<{ input_parameters: string; priority: string }>({ input_parameters: '{}', priority: 'normal' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    setLoading(true)
    get_pipeline(id).then(setPipeline).catch(e => setToast((e as Error).message)).finally(() => setLoading(false))
  }, [id])
  const openEdit = () => { if (pipeline) { setForm({ name: pipeline.name, description: pipeline.description || '', schedule: pipeline.schedule || '', steps: JSON.stringify(pipeline.steps, null, 2) }); setModalOpen(true) } }
  const handleSave = async () => {
    if (!id) return
    setSaving(true)
    try { await update_pipeline(id, { ...form, steps: JSON.parse(form.steps), schedule: form.schedule || undefined } as PipelineUpdate); setToast('Pipeline updated'); setModalOpen(false); const p = await get_pipeline(id); setPipeline(p) }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  const handleExec = async () => {
    if (!id) return
    setSaving(true)
    try { const res = await execute_pipeline(id, { input_parameters: JSON.parse(execForm.input_parameters), priority: execForm.priority }); setToast('Execution started'); setExecModal(false); navigate(`/executions/${res.id}`) }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  if (loading) return <div className="page-content"><div className="loading-skeleton skeleton-card" /></div>
  if (!pipeline) return <div className="page-content"><p>Pipeline not found</p></div>
  const statusColors: Record<string, string> = { active: 'green', inactive: 'gray', paused: 'yellow', error: 'red' }
  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><a onClick={() => navigate('/pipelines')}>Pipelines</a><span>/</span><span>{pipeline.name}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div><h1 className="page-title">{pipeline.name}</h1><p className="page-subtitle">{pipeline.description || 'No description'}</p></div>
          <div className="page-actions"><button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button><button className="btn btn-secondary" onClick={openEdit}>Edit</button><button className="btn btn-primary" onClick={() => { setExecForm({ input_parameters: '{}', priority: 'normal' }); setExecModal(true) }}>▶️ Execute</button></div>
        </div>
      </header>
      <div className="page-content">
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-section-header">🔄 Pipeline Details</div>
            <div className="detail-section-body">
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${statusColors[pipeline.status]}`}>{pipeline.status}</span></div>
              {pipeline.schedule && <div className="detail-row"><span className="detail-label">Schedule</span><span className="detail-value">{pipeline.schedule}</span></div>}
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</span></div>
            </div>
          </div>
          <div className="detail-section">
            <div className="detail-section-header">📋 Steps ({pipeline.steps?.length || 0})</div>
            <div className="detail-section-body">
              {pipeline.steps && pipeline.steps.map((step: PipelineStep, i: number) => (
                <div key={i} style={{ padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: '8px' }}>
                  <div style={{ fontWeight: '600', marginBottom: '4px' }}>Step {step.order}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Agent: {step.agent_id}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">Edit Pipeline</h2><button className="modal-close" onClick={() => setModalOpen(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Name</label><input className="input form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Description</label><textarea className="input form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Schedule</label><input className="input form-input" value={form.schedule} onChange={e => setForm(f => ({ ...f, schedule: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Steps (JSON)</label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={form.steps} onChange={e => setForm(f => ({ ...f, steps: e.target.value }))} rows={8} /></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </div></div>
      )}
      {execModal && (
        <div className="modal-overlay" onClick={() => setExecModal(false)}><div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header"><h2 className="modal-title">Execute Pipeline</h2><button className="modal-close" onClick={() => setExecModal(false)}>✕</button></div>
          <div className="modal-body">
            <div className="form-group"><label className="form-label">Input Parameters (JSON)</label><textarea className="input form-input" style={{ fontFamily: 'monospace' }} value={execForm.input_parameters} onChange={e => setExecForm(f => ({ ...f, input_parameters: e.target.value }))} rows={6} /></div>
            <div className="form-group"><label className="form-label">Priority</label><select className="input form-input" value={execForm.priority} onChange={e => setExecForm(f => ({ ...f, priority: e.target.value }))}><option value="low">low</option><option value="normal">normal</option><option value="high">high</option><option value="critical">critical</option></select></div>
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setExecModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleExec} disabled={saving}>{saving ? 'Starting...' : 'Execute'}</button></div>
        </div></div>
      )}
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}