import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { change_password } from '../api-client';
export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.new_password !== form.confirm_password) {
      setToast({ msg: 'Passwords do not match', type: 'error' });
      return;
    }
    setLoading(true);
    try {
      await change_password({ current_password: form.current_password, new_password: form.new_password });
      setToast({ msg: 'Password changed successfully', type: 'success' });
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) { setToast({ msg: (err as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  return (
    <div style={{ maxWidth: 480 }}>
      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ marginBottom: 20 }}>Change Password</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Current Password <span className="required">*</span></label>
            <input type="password" className="form-input" value={form.current_password} onChange={e => setForm({ ...form, current_password: e.target.value })} required minLength={8} />
          </div>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">New Password <span className="required">*</span></label>
            <input type="password" className="form-input" value={form.new_password} onChange={e => setForm({ ...form, new_password: e.target.value })} required minLength={8} />
          </div>
          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label">Confirm New Password <span className="required">*</span></label>
            <input type="password" className={`form-input ${form.confirm_password && form.new_password !== form.confirm_password ? 'error' : ''}`} value={form.confirm_password} onChange={e => setForm({ ...form, confirm_password: e.target.value })} required minLength={8} />
            {form.confirm_password && form.new_password !== form.confirm_password && <div className="form-error">Passwords do not match</div>}
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Change Password'}</button>
          </div>
        </form>
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}