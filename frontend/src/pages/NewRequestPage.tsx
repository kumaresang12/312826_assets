import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_request, get_categories, get_users } from '../api-client';
import type { RequestCreate, CategoryResponse, UserResponse, Priority } from '../types';
import { PRIORITY_OPTIONS } from '../types';
export default function NewRequestPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [form, setForm] = useState<RequestCreate>({
    title: '',
    category_id: '',
    sub_category: null,
    priority: 'medium',
    description: '',
    due_date: null,
    assignee_id: null,
    requester_id: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successModal, setSuccessModal] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [cats, usersRes] = await Promise.all([get_categories(), get_users({ page_size: 100 })]);
        setCategories(cats);
        setUsers(usersRes.items.filter(u => u.role === 'agent' || u.role === 'admin'));
        const currentUser = localStorage.getItem('current_user');
        if (currentUser) {
          const user = JSON.parse(currentUser);
          setForm(prev => ({ ...prev, requester_id: user.id }));
        }
        if (cats.length > 0) {
          setForm(prev => ({ ...prev, category_id: cats[0].id }));
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const selectedCategory = categories.find(c => c.id === form.category_id);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.description.length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await create_request(form);
      setSuccessModal(result.ticket_id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) {
    return <div className="card"><div className="skeleton" style={{ height: 400 }}></div></div>;
  }
  return (
    <div>
      <div className="card" style={{ maxWidth: 700 }}>
        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ background: '#fee2e2', color: '#dc2626', padding: '0.75rem', borderRadius: 'var(--radius)', marginBottom: '1rem', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              type="text"
              className="form-input"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              maxLength={100}
              required
              placeholder="Brief summary of your request"
            />
            <div className="form-hint">{form.title.length}/100 characters</div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-select"
                value={form.category_id}
                onChange={e => setForm({ ...form, category_id: e.target.value, sub_category: null })}
                required
              >
                {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            </div>
            {selectedCategory && selectedCategory.sub_categories.length > 0 && (
              <div className="form-group">
                <label className="form-label">Sub-category</label>
                <select
                  className="form-select"
                  value={form.sub_category || ''}
                  onChange={e => setForm({ ...form, sub_category: e.target.value || null })}
                >
                  <option value="">Select...</option>
                  {selectedCategory.sub_categories.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Priority *</label>
              <select
                className="form-select"
                value={form.priority}
                onChange={e => setForm({ ...form, priority: e.target.value as Priority })}
                required
              >
                {PRIORITY_OPTIONS.map(p => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={form.due_date || ''}
                onChange={e => setForm({ ...form, due_date: e.target.value || null })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description * (min 20 characters)</label>
            <textarea
              className="form-textarea"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              required
              placeholder="Provide detailed information about your request..."
              style={{ minHeight: 150 }}
            />
            <div className="form-hint">{form.description.length} characters</div>
          </div>
          <div className="form-group">
            <label className="form-label">Assign to</label>
            <select
              className="form-select"
              value={form.assignee_id || ''}
              onChange={e => setForm({ ...form, assignee_id: e.target.value || null })}
            >
              <option value="">Leave unassigned</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/requests')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
      {successModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-body success-modal">
              <div className="success-icon">✓</div>
              <h3>Request Created!</h3>
              <p>Your request has been submitted successfully.</p>
              <div className="ticket-id">{successModal}</div>
              <button className="btn btn-primary" onClick={() => navigate('/requests')}>
                View All Requests
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}