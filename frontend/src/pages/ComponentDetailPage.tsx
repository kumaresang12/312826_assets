import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_component, update_component } from '../api-client'
import type { Component, ComponentRequest } from '../types'
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types'

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<Component | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ComponentRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadComponent = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await get_component(id);
        setComponent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadComponent();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openEditModal = () => {
    if (!component) return;
    setEditForm({
      name: component.name,
      description: component.description,
      type: component.type,
      wave: component.wave,
      status: component.status,
      priority: component.priority,
      php_file_path: component.php_file_path,
      jakarta_class_name: component.jakarta_class_name,
      estimated_hours: component.estimated_hours,
      actual_hours: component.actual_hours,
      assignee: component.assignee,
      notes: component.notes,
    });
    setShowEditModal(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!component || !editForm) return;
    try {
      const updatedComponent = await update_component(component.id, editForm);
      setComponent(updatedComponent);
      setShowEditModal(false);
      setEditForm(null);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray';
      case 'in_progress': return 'badge-blue';
      case 'completed': return 'badge-green';
      case 'blocked': return 'badge-red';
      default: return 'badge-gray';
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case 'critical': return 'badge-red';
      case 'high': return 'badge-orange';
      case 'medium': return 'badge-yellow';
      case 'low': return 'badge-green';
      default: return 'badge-gray';
    }
  };

  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!component) return <div className="error">Component not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/tests?component_id=${component.id}`)}>
            View Tests
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Component Details</h3>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{component.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value">
                <span className="badge badge-gray">{component.type}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Wave</div>
              <div className="detail-value">
                <span className="badge badge-blue">Wave {component.wave}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`badge ${getStatusBadgeClass(component.status)}`}>{component.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value">
                <span className={`badge ${getPriorityBadgeClass(component.priority)}`}>{component.priority}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assignee</div>
              <div className="detail-value">{component.assignee || 'Unassigned'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{component.estimated_hours}h</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{component.actual_hours ? `${component.actual_hours}h` : 'Not recorded'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">PHP File Path</div>
              <div className="detail-value">{component.php_file_path || 'Not specified'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Jakarta Class Name</div>
              <div className="detail-value">{component.jakarta_class_name || 'Not specified'}</div>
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
          
          {component.description && (
            <div style={{ marginTop: '2rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                {component.description}
              </div>
            </div>
          )}
          
          {component.notes && (
            <div style={{ marginTop: '2rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value" style={{ marginTop: '0.5rem', whiteSpace: 'pre-wrap' }}>
                {component.notes}
              </div>
            </div>
          )}
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Component</h3>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name <span className="form-required">*</span></label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, type: e.target.value as any } : null)}
                    >
                      {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Wave <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.wave}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, wave: Number(e.target.value) } : null)}
                    >
                      {[1,2,3,4,5,6,7].map(w => <option key={w} value={w}>Wave {w}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                    >
                      {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority <span className="form-required">*</span></label>
                    <select
                      className="select"
                      required
                      value={editForm.priority}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, priority: e.target.value as any } : null)}
                    >
                      {COMPONENT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours <span className="form-required">*</span></label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="0"
                      step="0.1"
                      value={editForm.estimated_hours}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, estimated_hours: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input
                      type="number"
                      className="input"
                      min="0"
                      step="0.1"
                      value={editForm.actual_hours || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, actual_hours: e.target.value ? Number(e.target.value) : null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.assignee || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, assignee: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PHP File Path</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.php_file_path || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, php_file_path: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Jakarta Class Name</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.jakarta_class_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, jakarta_class_name: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Description</label>
                    <textarea
                      className="textarea"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value || null } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Component
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}