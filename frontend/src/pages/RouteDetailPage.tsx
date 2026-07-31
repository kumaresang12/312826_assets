import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_route, update_route, list_team_members } from '../api-client';
import type { RouteResponse, RouteUpdate, TeamMemberResponse } from '../types';
import { WAVE_OPTIONS, ROUTE_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
export default function RouteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<RouteUpdate>({});
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [routeData, membersData] = await Promise.all([
          get_route(id),
          list_team_members({ page_size: 100 })
        ]);
        setRoute(routeData);
        setTeamMembers(membersData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEdit = () => {
    if (!route) return;
    setEditForm({
      route_path: route.route_path,
      route_name: route.route_name,
      description: route.description || '',
      wave: route.wave,
      complexity: route.complexity,
      status: route.status,
      angular_components_count: route.angular_components_count,
      estimated_hours: route.estimated_hours || undefined,
      actual_hours: route.actual_hours || undefined,
      assigned_member_id: route.assigned_member_id,
      lighthouse_score: route.lighthouse_score || undefined,
      test_coverage_percent: route.test_coverage_percent || undefined,
      notes: route.notes || ''
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await update_route(id, editForm);
      setRoute(updated);
      setShowEdit(false);
      setToast('Route updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const scoreClass = (score: number | null) => {
    if (score === null) return '';
    if (score >= 90) return 'score-good';
    if (score >= 70) return 'score-ok';
    return 'score-bad';
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!route) return <div className="error">Route not found</div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{route.route_name}</h1>
          <p style={{ color: 'var(--text-muted)' }}>{route.route_path}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Wave</div>
            <div className="detail-value"><span className={`pill pill-${route.wave}`}>{route.wave.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${route.status}`}>{route.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill pill-${route.complexity}`}>{route.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assigned To</div>
            <div className="detail-value">{route.assigned_member_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Components</div>
            <div className="detail-value">{route.angular_components_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{route.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{route.actual_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Lighthouse Score</div>
            <div className={`detail-value ${scoreClass(route.lighthouse_score)}`}>{route.lighthouse_score ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className={`detail-value ${scoreClass(route.test_coverage_percent)}`}>{route.test_coverage_percent !== null ? `${route.test_coverage_percent.toFixed(1)}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(route.created_at).toLocaleDateString()}</div>
          </div>
          {route.description && (
            <div className="detail-item detail-full">
              <div className="detail-label">Description</div>
              <div className="detail-value">{route.description}</div>
            </div>
          )}
          {route.notes && (
            <div className="detail-item detail-full">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{route.notes}</div>
            </div>
          )}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Route</h2>
              <button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Route Path</label>
                <input className="form-input" value={editForm.route_path || ''} onChange={e => setEditForm({ ...editForm, route_path: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Route Name</label>
                <input className="form-input" value={editForm.route_name || ''} onChange={e => setEditForm({ ...editForm, route_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || ''} onChange={e => setEditForm({ ...editForm, wave: e.target.value as RouteUpdate['wave'] })}>
                  {WAVE_OPTIONS.map(w => <option key={w} value={w}>{w.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm({ ...editForm, complexity: e.target.value as RouteUpdate['complexity'] })}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as RouteUpdate['status'] })}>
                  {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Member</label>
                <select className="form-select" value={editForm.assigned_member_id || ''} onChange={e => setEditForm({ ...editForm, assigned_member_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score (0-100)</label>
                <input type="number" className="form-input" value={editForm.lighthouse_score || ''} onChange={e => setEditForm({ ...editForm, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage % (0-100)</label>
                <input type="number" className="form-input" value={editForm.test_coverage_percent || ''} onChange={e => setEditForm({ ...editForm, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}