import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_tasks } from '../api-client';
import type { ComponentResponse, ComponentUpdate, TaskResponse, Phase, ComponentStatus, Complexity } from '../types';
import { COMPONENT_STATUS_OPTIONS, PHASE_OPTIONS, COMPLEXITY_OPTIONS } from '../types';

const phaseLabels: Record<Phase, string> = {
  phase_1: 'Phase 1: Foundation',
  phase_2: 'Phase 2: Core Migration',
  phase_3: 'Phase 3: Feature Migration',
  phase_4: 'Phase 4: Completion',
};

const statusColors: Record<ComponentStatus, string> = {
  pending: 'pill-gray',
  in_progress: 'pill-blue',
  completed: 'pill-green',
  blocked: 'pill-red',
};

const complexityColors: Record<Complexity, string> = {
  low: 'pill-green',
  medium: 'pill-yellow',
  high: 'pill-red',
};

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_component(id);
        setComponent(data);
        setForm({
          name: data.name,
          description: data.description || '',
          phase: data.phase,
          complexity: data.complexity,
          status: data.status,
          progress: data.progress,
          priority: data.priority,
          estimated_hours: data.estimated_hours || undefined,
          angular_path: data.angular_path || '',
          react_path: data.react_path || '',
          owner: data.owner || '',
        });
        const taskRes = await list_tasks({ component_id: id, page_size: 50 });
        setTasks(taskRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!component) return null;

  const progressColor = component.progress < 34 ? 'red' : component.progress < 67 ? 'yellow' : 'green';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{phaseLabels[component.phase]}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[component.status]}`}>{component.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill ${complexityColors[component.complexity]}`}>{component.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value">{component.priority}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div className="progress-bar" style={{ width: '150px' }}>
                <div className={`progress-fill ${progressColor}`} style={{ width: `${component.progress}%` }} />
              </div>
              <div className="progress-text">{component.progress}%</div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Owner</div>
            <div className="detail-value">{component.owner || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{component.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Task Count</div>
            <div className="detail-value">{component.task_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{component.angular_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{component.react_path || '-'}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{component.description || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-title" style={{ marginBottom: '1rem' }}>Related Tasks ({tasks.length})</div>
        {tasks.length === 0 ? (
          <div className="empty-state"><div className="empty-state-text">No tasks found</div></div>
        ) : (
          <ul style={{ listStyle: 'none' }}>
            {tasks.map((t) => (
              <li key={t.id} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--gray-200)', cursor: 'pointer' }} onClick={() => navigate(`/tasks/${t.id}`)}>
                <span style={{ fontWeight: 500 }}>{t.task_number}</span> — {t.title}
                {t.is_overdue && <span className="badge badge-overdue" style={{ marginLeft: '0.5rem' }}>OVERDUE</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Component</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={form.phase || ''} onChange={(e) => setForm({ ...form, phase: e.target.value as Phase })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{phaseLabels[p]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={form.complexity || ''} onChange={(e) => setForm({ ...form, complexity: e.target.value as Complexity })}>
                  {COMPLEXITY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input className="form-input" type="number" min="0" max="100" value={form.progress ?? ''} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority (1-5)</label>
                <input className="form-input" type="number" min="1" max="5" value={form.priority ?? ''} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-input" value={form.owner || ''} onChange={(e) => setForm({ ...form, owner: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}