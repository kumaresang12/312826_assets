import { useState, useEffect } from 'react';
import { get_training_modules, create_training_module, update_training_module, delete_training_module } from '../api-client';
import type { TrainingModuleResponse, TrainingModuleCreateRequest } from '../types';
import { TRAINING_SKILL_LEVEL_OPTIONS, TRAINING_CATEGORY_OPTIONS } from '../types';

const skillColors: Record<string, string> = { beginner: 'badge-gray', intermediate: 'badge-blue', advanced: 'badge-purple' };

function TrainingModulesPage() {
  const [data, setData] = useState<TrainingModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [skillFilter, setSkillFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TrainingModuleResponse | null>(null);
  const [form, setForm] = useState<TrainingModuleCreateRequest>({ name: '', skill_level: 'beginner', category: 'fundamentals', duration_hours: 1 });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await get_training_modules({ skill_level: skillFilter || undefined, category: categoryFilter || undefined });
      setData(res);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [skillFilter, categoryFilter]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_training_module(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Module updated');
      } else {
        const created = await create_training_module(form);
        setData([...data, created]);
        setToast('Module created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', skill_level: 'beginner', category: 'fundamentals', duration_hours: 1 });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: TrainingModuleResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_training_module(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Module deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: TrainingModuleResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, skill_level: item.skill_level, category: item.category, duration_hours: item.duration_hours, order_index: item.order_index, content_url: item.content_url, is_required: item.is_required });
    setModalOpen(true);
  };

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Training Modules</h1><p className="page-subtitle">React training curriculum</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', skill_level: 'beginner', category: 'fundamentals', duration_hours: 1 }); setModalOpen(true); }}>+ Add Module</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Skill Level</label>
          <select className="input" value={skillFilter} onChange={e => setSkillFilter(e.target.value)}>
            <option value="">All</option>
            {TRAINING_SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="input" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">All</option>
            {TRAINING_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
        {data.map(m => (
          <div key={m.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{m.name}</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`badge ${skillColors[m.skill_level]}`}>{m.skill_level}</span>
                  <span className="badge badge-purple">{m.category.replace('_', ' ')}</span>
                  {m.is_required && <span className="badge badge-red">Required</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}>✏️</button>
                <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(m)}>🗑️</button>
              </div>
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginBottom: 16 }}>{m.description || 'No description'}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--color-text-muted)' }}>
              <span>⏱️ {m.duration_hours}h</span>
              <span>👥 {m.enrolled_count} enrolled</span>
              <span>✅ {m.completion_count} completed</span>
            </div>
          </div>
        ))}
      </div>
      {data.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📚</div>
          <div className="empty-state-title">No training modules</div>
          <p>Create your first training module to get started.</p>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Module' : 'Create Module'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Skill Level<span className="required">*</span></label>
                  <select className="form-input" value={form.skill_level} onChange={e => setForm({ ...form, skill_level: e.target.value as typeof form.skill_level })}>
                    {TRAINING_SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category<span className="required">*</span></label>
                  <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as typeof form.category })}>
                    {TRAINING_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Duration (hours)<span className="required">*</span></label>
                  <input type="number" className="form-input" min={0} step={0.5} value={form.duration_hours} onChange={e => setForm({ ...form, duration_hours: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Order Index</label>
                  <input type="number" className="form-input" min={0} value={form.order_index || 0} onChange={e => setForm({ ...form, order_index: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Content URL</label>
                <input className="form-input" value={form.content_url || ''} onChange={e => setForm({ ...form, content_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={form.is_required || false} onChange={e => setForm({ ...form, is_required: e.target.checked })} />
                  Required for all team members
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default TrainingModulesPage;