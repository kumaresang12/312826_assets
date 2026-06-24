import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_current_member, update_current_member } from '../api-client';
import type { MemberResponse, MemberUpdateRequest } from '../types';
export default function ProfilePage() {
  const navigate = useNavigate();
  const [member, setMember] = useState<MemberResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<MemberUpdateRequest>({
    first_name: '',
    last_name: '',
    phone: '',
    address: ''
  });
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_current_member();
        setMember(data);
        setForm({
          first_name: data.first_name,
          last_name: data.last_name,
          phone: data.phone || '',
          address: data.address || ''
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await update_current_member(form);
      setMember(updated);
      setEditing(false);
      setToast('Profile updated successfully!');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    if (member) {
      setForm({
        first_name: member.first_name,
        last_name: member.last_name,
        phone: member.phone || '',
        address: member.address || ''
      });
    }
    setEditing(false);
    setError(null);
  };
  if (loading) return <div className="loading">Loading profile...</div>;
  if (!member) return <div className="toast toast-error" style={{ position: 'static' }}>Failed to load profile</div>;
  return (
    <div>
      <h1 className="page-title">My Profile</h1>
      {toast && <div className="toast toast-success">{toast}</div>}
      {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
      <div className="card" style={{ maxWidth: 600 }}>
        <div className="profile-header">
          <div className="profile-avatar">
            {member.first_name.charAt(0)}{member.last_name.charAt(0)}
          </div>
          <div className="profile-info">
            <h2>{member.first_name} {member.last_name}</h2>
            <p>{member.member_number}</p>
            <span className={`pill ${member.membership_status === 'active' ? 'pill-green' : member.membership_status === 'suspended' ? 'pill-yellow' : 'pill-red'}`}>
              {member.membership_status}
            </span>
          </div>
        </div>
        <h3 className="section-title">Account Information</h3>
        <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="detail-item">
            <span className="detail-label">Email</span>
            <span className="detail-value">{member.email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Member Since</span>
            <span className="detail-value">{new Date(member.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <h3 className="section-title">Personal Information</h3>
        {editing ? (
          <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-input"
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCancel}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="detail-grid" style={{ marginBottom: '1.5rem' }}>
              <div className="detail-item">
                <span className="detail-label">First Name</span>
                <span className="detail-value">{member.first_name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Last Name</span>
                <span className="detail-value">{member.last_name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Phone</span>
                <span className="detail-value">{member.phone || '-'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Address</span>
                <span className="detail-value">{member.address || '-'}</span>
              </div>
            </div>
            <div className="actions">
              <button className="btn btn-primary" onClick={() => setEditing(true)}>
                Edit Profile
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/change-password')}>
                Change Password
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}