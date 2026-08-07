import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_request, get_users, get_categories } from '../api-client';
import type { RequestCreate, User, CategoryItem } from '../types';
import { PRIORITY_OPTIONS, CATEGORY_OPTIONS } from '../types';

export default function NewRequestPage() {
  const [form, setForm] = useState<RequestCreate>({ title: '', description: '', category: 'it_support', priority: 'medium', requester_id: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  useEffect(() => {
    if (user.id) setForm(f => ({ ...f, requester_id: user.id }));
    const loadData = async () => {
      try {
        const [agentsRes, catsRes] = await Promise.all([get_users({ role: 'agent', page_size: 100 }), get_categories()]);
        setAgents(agentsRes.items);
        setCategories(catsRes.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadData();
  }, [user.id]);
  const selectedCategory = categories.find(c => c.slug === form.category);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.description.length < 20) {
      setToast('Description must be at least 20 characters');
      return;
    }
    setLoading(true);
    try {
      const result = await create_request(form);
      setToast(`Request created: ${result.ticket_id}`);
      setTimeout(() => navigate('/requests'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">New Request</h1>
      </div>
      <div className="card" style={{ maxWidth: 600 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} placeholder="Brief summary of your request" />
          </div>
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as RequestCreate['category'], sub_category: null })}>
              {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
          </div>
          {selectedCategory && selectedCategory.sub_categories.length > 0 && (
            <div className="form-group">
              <label className="form-label">Sub-Category</label>
              <select className="form-select" value={form.sub_category || ''} onChange={e => setForm({ ...form, sub_category: e.target.value || null })}>
                <option value="">Select...</option>
                {selectedCategory.sub_categories.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Priority *</label>
            <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as RequestCreate['priority'] })}>
              {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Description * (min 20 characters)</label>
            <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required minLength={20} maxLength={1000} placeholder="Detailed description of your request..." rows={5} />
            <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>{form.description.length}/1000</span>
          </div>
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input className="form-input" type="datetime-local" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
          </div>
          {(user.role === 'agent' || user.role === 'admin') && (
            <div className="form-group">
              <label className="form-label">Assign To</label>
              <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value || null })}>
                <option value="">Unassigned</option>
                {agents.map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
              </select>
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/requests')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Submitting...' : 'Submit Request'}</button>
          </div>
        </form>
      </div>
      {toast && <div className={`toast ${toast.startsWith('Request created') ? 'success' : 'error'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}