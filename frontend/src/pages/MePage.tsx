import { useEffect, useState } from 'react';
import { get_current_teacher, update_current_teacher } from '../api-client';
import type { TeacherResponse, TeacherUpdateRequest } from '../types';
export default function MePage() {
  const [teacher, setTeacher] = useState<TeacherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<TeacherUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_current_teacher();
        setTeacher(data);
        setForm({ first_name: data.first_name, last_name: data.last_name });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await update_current_teacher(form);
      setTeacher(updated);
      setEditing(false);
      setToast('Profile updated');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="page-content">Loading...</div>;
  if (error) return <div className="page-content" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <h1 className="page-title">My Profile</h1>
      <div className="card">
        {!editing ? (
          <>
            <p><strong>Email:</strong> {teacher?.email}</p>
            <p><strong>Name:</strong> {teacher?.first_name} {teacher?.last_name}</p>
            <p><strong>Joined:</strong> {teacher?.created_at ? new Date(teacher.created_at).toLocaleDateString() : ''}</p>
            <button className="btn btn-primary" onClick={() => setEditing(true)} style={{ marginTop: '1rem' }}>
              Edit Profile
            </button>
          </>
        ) : (
          <>
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input
                className="form-input"
                value={form.first_name || ''}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                className="form-input"
                value={form.last_name || ''}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast toast-success">{toast}</div>}
    </div>
  );
}