import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_risk, update_risk, delete_risk, list_modules, list_team_members } from '../api-client';
import type { RiskResponse, RiskUpdate, ModuleResponse, TeamMemberResponse } from '../types';
import { RISK_SEVERITY_OPTIONS, RISK_STATUS_OPTIONS } from '../types';

export default function RiskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [risk, setRisk] = useState<RiskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<RiskUpdate>({});
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);

  const loadRisk = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_risk(id);
      setRisk(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const data = await list_team_members({ page_size: 100 });
      setTeamMembers(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadRisk();
    loadModules();
    loadTeamMembers();
  }, [id]);

  const openEditModal = () => {
    if (!risk) return;
    setForm({
      title: risk.title,
      description: risk.description || '',
      severity: risk.severity,
      status: risk.status,
      mitigation_plan: risk.mitigation_plan,
      module_id: risk.module_id,
      owner_member_id: risk.owner_member_id,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_risk(id, form);
      setRisk(updated);
      setShowModal(false);
      setToast('Risk updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async () => {
    if (!id || !risk) return;
    if (!window.confirm(`Delete risk "${risk.title}"?`)) return;
    try {
      await delete_risk(id);
      navigate('/risks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getSeverityPillClass = (severity: string) => {
    const map: Record<string, string> = {
      low: 'pill-green',
      medium: 'pill-yellow',
      high: 'pill-orange',
      critical: 'pill-red',
    };
    return map[severity] || 'pill-gray';
  };

  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      identified: 'pill-blue',
      mitigating: 'pill-yellow',
      resolved: 'pill-green',
      accepted: 'pill-gray',
    };
    return map[status] || 'pill-gray';
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  if (loading) return <div className="loading">Loading risk...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!risk) return <div className="error-message">Risk not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{risk.title}</h1>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <span className={`pill ${getSeverityPillClass(risk.severity)}`}>{risk.severity}</span>
            <span className={`pill ${getStatusPillClass(risk.status)}`}>{risk.status}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Module</div>
              <div className="detail-value">
                {risk.module_id && risk.module_name ? (
                  <a className="detail-link" onClick={() => navigate(`/modules/${risk.module_id}`)}>{risk.module_name}</a>
                ) : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Owner</div>
              <div className="detail-value">
                {risk.owner_member_id && risk.owner_name ? (
                  <a className="detail-link" onClick={() => navigate(`/team/${risk.owner_member_id}`)}>{risk.owner_name}</a>
                ) : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(risk.created_at).toLocaleDateString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(risk.updated_at).toLocaleDateString()}</div>
            </div>
          </div>
          {risk.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{risk.description}</div>
            </div>
          )}
          {risk.mitigation_plan && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Mitigation Plan</div>
              <div className="detail-value">{risk.mitigation_plan}</div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Risk</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input type="text" className="form-input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as RiskUpdate['severity'] })}>
                    {RISK_SEVERITY_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as RiskUpdate['status'] })}>
                    {RISK_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mitigation Plan</label>
                  <textarea className="form-textarea" value={form.mitigation_plan || ''} onChange={(e) => setForm({ ...form, mitigation_plan: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Module</label>
                  <select className="form-select" value={form.module_id || ''} onChange={(e) => setForm({ ...form, module_id: e.target.value || null })}>
                    <option value="">None</option>
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Owner</label>
                  <select className="form-select" value={form.owner_member_id || ''} onChange={(e) => setForm({ ...form, owner_member_id: e.target.value || null })}>
                    <option value="">None</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}