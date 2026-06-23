import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_forecast, update_forecast, list_forecast_versions, create_forecast_version, update_forecast_version, delete_forecast_version } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ForecastResponse, ForecastUpdate, ForecastVersionResponse, ForecastVersionCreate, ForecastVersionUpdate, ForecastStatus } from '../types';
import { FORECAST_STATUS_OPTIONS } from '../types';
export default function ForecastDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [versions, setVersions] = useState<ForecastVersionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [showEditVersionModal, setShowEditVersionModal] = useState(false);
  const [editingVersion, setEditingVersion] = useState<ForecastVersionResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<ForecastUpdate>({});
  const [versionForm, setVersionForm] = useState<ForecastVersionCreate>({ predicted_value: 0, assumptions: '', methodology: '', confidence_level: 50 });
  const [editVersionForm, setEditVersionForm] = useState<ForecastVersionUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [forecastData, versionsData] = await Promise.all([
        get_forecast(id),
        list_forecast_versions(id)
      ]);
      setForecast(forecastData);
      setVersions(versionsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleEditClick = () => {
    if (!forecast) return;
    setEditForm({
      name: forecast.name,
      description: forecast.description,
      business_unit: forecast.business_unit,
      forecast_date: forecast.forecast_date,
      target_value: forecast.target_value,
      currency: forecast.currency,
      status: forecast.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!forecast) return;
    setSubmitting(true);
    try {
      await update_forecast(forecast.id, editForm);
      setShowEditModal(false);
      setToast('Forecast updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateVersion = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await create_forecast_version(id, versionForm);
      setShowVersionModal(false);
      setVersionForm({ predicted_value: 0, assumptions: '', methodology: '', confidence_level: 50 });
      setToast('Version created successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditVersion = (version: ForecastVersionResponse) => {
    setEditingVersion(version);
    setEditVersionForm({
      predicted_value: version.predicted_value,
      assumptions: version.assumptions,
      methodology: version.methodology,
      confidence_level: version.confidence_level,
      is_active: version.is_active
    });
    setShowEditVersionModal(true);
  };
  const handleUpdateVersion = async () => {
    if (!editingVersion) return;
    setSubmitting(true);
    try {
      await update_forecast_version(editingVersion.id, editVersionForm);
      setShowEditVersionModal(false);
      setEditingVersion(null);
      setToast('Version updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteVersion = async (versionId: string) => {
    if (!window.confirm('Are you sure you want to delete this version?')) return;
    try {
      await delete_forecast_version(versionId);
      setToast('Version deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (value: number, currency: string) => `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const formatDateTime = (date: string) => new Date(date).toLocaleString();
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', in_review: 'pill-blue', approved: 'pill-green', archived: 'pill-gray-dark' };
    return map[status] || 'pill-gray';
  };
  const formatVariance = (variance: number, percentage: number) => {
    const sign = variance >= 0 ? '+' : '';
    const className = variance >= 0 ? 'variance-positive' : 'variance-negative';
    return <span className={className}>{sign}{variance.toLocaleString()} ({sign}{percentage.toFixed(2)}%)</span>;
  };
  const versionColumns: Column<ForecastVersionResponse>[] = [
    { key: 'version_number', header: 'Version #' },
    { key: 'predicted_value', header: 'Predicted Value', render: v => forecast ? formatCurrency(Number(v), forecast.currency) : String(v) },
    { key: 'variance', header: 'Variance', render: (_, row) => formatVariance(row.variance, row.variance_percentage) },
    { key: 'confidence_level', header: 'Confidence', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${Number(v)}%` }}></div>
        </div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'is_active', header: 'Active', render: v => v ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span> },
    { key: 'created_at', header: 'Created', render: v => formatDateTime(String(v)) }
  ];
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><div className="card-body" style={{ color: 'var(--color-error)' }}>{error}</div></div>;
  }
  if (!forecast) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{forecast.name}</h1>
          <span className={`pill ${getStatusPillClass(forecast.status)}`}>{forecast.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={handleEditClick}>Edit Forecast</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Forecast Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Forecast Number</div>
              <div className="detail-value">{forecast.forecast_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Business Unit</div>
              <div className="detail-value">{forecast.business_unit}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Forecast Date</div>
              <div className="detail-value">{formatDate(forecast.forecast_date)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Value</div>
              <div className="detail-value">{formatCurrency(forecast.target_value, forecast.currency)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Versions</div>
              <div className="detail-value">{forecast.version_count}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDateTime(forecast.created_at)}</div>
            </div>
          </div>
          {forecast.description && (
            <div className="detail-item" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{forecast.description}</div>
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Forecast Versions</span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowVersionModal(true)}>+ Add Version</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <DataTable
            data={versions}
            columns={versionColumns}
            actions={row => (
              <div className="actions">
                <button className="icon-btn" onClick={() => handleEditVersion(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDeleteVersion(row.id)} title="Delete">🗑️</button>
              </div>
            )}
          />
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Forecast</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Business Unit</label>
                <input type="text" className="form-input" value={editForm.business_unit || ''} onChange={e => setEditForm(f => ({ ...f, business_unit: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Forecast Date</label>
                <input type="date" className="form-input" value={editForm.forecast_date || ''} onChange={e => setEditForm(f => ({ ...f, forecast_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Value</label>
                <input type="number" className="form-input" value={editForm.target_value || 0} onChange={e => setEditForm(f => ({ ...f, target_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <input type="text" className="form-input" value={editForm.currency || ''} maxLength={3} onChange={e => setEditForm(f => ({ ...f, currency: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ForecastStatus }))}>
                  {FORECAST_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showVersionModal && (
        <div className="modal-overlay" onClick={() => setShowVersionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Version</span>
              <button className="icon-btn" onClick={() => setShowVersionModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Predicted Value</label>
                <input type="number" className="form-input" value={versionForm.predicted_value} onChange={e => setVersionForm(f => ({ ...f, predicted_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Assumptions</label>
                <textarea className="form-textarea" value={versionForm.assumptions} onChange={e => setVersionForm(f => ({ ...f, assumptions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Methodology</label>
                <textarea className="form-textarea" value={versionForm.methodology || ''} onChange={e => setVersionForm(f => ({ ...f, methodology: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Confidence Level (0-100)</label>
                <input type="number" className="form-input" min={0} max={100} value={versionForm.confidence_level || 50} onChange={e => setVersionForm(f => ({ ...f, confidence_level: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVersionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateVersion} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditVersionModal && editingVersion && (
        <div className="modal-overlay" onClick={() => setShowEditVersionModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Version #{editingVersion.version_number}</span>
              <button className="icon-btn" onClick={() => setShowEditVersionModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Predicted Value</label>
                <input type="number" className="form-input" value={editVersionForm.predicted_value || 0} onChange={e => setEditVersionForm(f => ({ ...f, predicted_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Assumptions</label>
                <textarea className="form-textarea" value={editVersionForm.assumptions || ''} onChange={e => setEditVersionForm(f => ({ ...f, assumptions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Methodology</label>
                <textarea className="form-textarea" value={editVersionForm.methodology || ''} onChange={e => setEditVersionForm(f => ({ ...f, methodology: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Confidence Level (0-100)</label>
                <input type="number" className="form-input" min={0} max={100} value={editVersionForm.confidence_level || 0} onChange={e => setEditVersionForm(f => ({ ...f, confidence_level: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input type="checkbox" checked={editVersionForm.is_active || false} onChange={e => setEditVersionForm(f => ({ ...f, is_active: e.target.checked }))} />
                  Active Version
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditVersionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateVersion} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}