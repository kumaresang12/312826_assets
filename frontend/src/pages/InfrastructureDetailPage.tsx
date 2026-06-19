import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_infrastructure_component, update_infrastructure_component, delete_infrastructure_component } from '../api-client';
import type { InfrastructureComponentResponse, InfrastructureComponentUpdate, ComponentType, ComponentStatus } from '../types';
import { COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';
export default function InfrastructureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<InfrastructureComponentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<InfrastructureComponentUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadComponent();
  }, [id]);
  const loadComponent = async () => {
    setLoading(true);
    try {
      const data = await get_infrastructure_component(id!);
      setComponent(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEdit = () => {
    if (!component) return;
    setEditForm({
      name: component.name,
      component_type: component.component_type,
      aws_service: component.aws_service,
      status: component.status,
      configuration: component.configuration,
      region: component.region,
      availability_zones: component.availability_zones,
      monthly_cost: component.monthly_cost,
      resource_arn: component.resource_arn
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!component) return;
    setSubmitting(true);
    try {
      await update_infrastructure_component(component.id, editForm);
      setShowEdit(false);
      setToast('Component updated');
      loadComponent();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!component || !window.confirm('Delete this component?')) return;
    try {
      await delete_infrastructure_component(component.id);
      navigate('/infrastructure');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!component) return null;
  const getStatusPill = (status: ComponentStatus) => {
    const colors: Record<ComponentStatus, string> = { planned: 'pill-gray', provisioning: 'pill-blue', active: 'pill-green', degraded: 'pill-yellow', decommissioned: 'pill-gray' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getTypePill = (type: ComponentType) => {
    const colors: Record<ComponentType, string> = { compute: 'pill-blue', database: 'pill-purple', cache: 'pill-orange', storage: 'pill-teal', network: 'pill-gray', security: 'pill-red' };
    return <span className={`pill ${colors[type]}`}>{type}</span>;
  };
  const formatCurrency = (val?: number) => val !== undefined ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{component.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Type</div>
              <div className="detail-value">{getTypePill(component.component_type)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">AWS Service</div>
              <div className="detail-value">{component.aws_service}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(component.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Region</div>
              <div className="detail-value">{component.region || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Availability Zones</div>
              <div className="detail-value">{component.availability_zones || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Monthly Cost</div>
              <div className="detail-value">{formatCurrency(component.monthly_cost)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Resource ARN</div>
              <div className="detail-value" style={{ wordBreak: 'break-all' }}>{component.resource_arn || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(component.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {component.configuration && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Configuration</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{component.configuration}</div>
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/infrastructure')}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-input" value={editForm.component_type || ''} onChange={e => setEditForm(f => ({ ...f, component_type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">AWS Service</label>
                <input className="form-input" value={editForm.aws_service || ''} onChange={e => setEditForm(f => ({ ...f, aws_service: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ComponentStatus }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Configuration</label>
                <textarea className="form-input" rows={3} value={editForm.configuration || ''} onChange={e => setEditForm(f => ({ ...f, configuration: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input className="form-input" value={editForm.region || ''} onChange={e => setEditForm(f => ({ ...f, region: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Availability Zones</label>
                <input className="form-input" value={editForm.availability_zones || ''} onChange={e => setEditForm(f => ({ ...f, availability_zones: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Cost ($)</label>
                <input type="number" className="form-input" min="0" step="0.01" value={editForm.monthly_cost ?? ''} onChange={e => setEditForm(f => ({ ...f, monthly_cost: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resource ARN</label>
                <input className="form-input" value={editForm.resource_arn || ''} onChange={e => setEditForm(f => ({ ...f, resource_arn: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}