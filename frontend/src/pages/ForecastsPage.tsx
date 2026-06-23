import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_forecasts, create_forecast, update_forecast, delete_forecast } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ForecastResponse, ForecastCreate, ForecastUpdate, ForecastListParams, ForecastStatus } from '../types';
import { FORECAST_STATUS_OPTIONS } from '../types';
export default function ForecastsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [forecasts, setForecasts] = useState<ForecastResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ForecastListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ForecastStatus) || undefined,
    business_unit: searchParams.get('business_unit') || ''
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingForecast, setEditingForecast] = useState<ForecastResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<ForecastCreate>({
    name: '',
    description: '',
    business_unit: '',
    forecast_date: '',
    target_value: 0,
    currency: 'USD'
  });
  const [editForm, setEditForm] = useState<ForecastUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadForecasts = async (params: ForecastListParams, pageNum: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_forecasts({ ...params, page: pageNum, page_size: 20 });
      setForecasts(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadForecasts(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ForecastListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_forecast(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', business_unit: '', forecast_date: '', target_value: 0, currency: 'USD' });
      setToast('Forecast created successfully');
      loadForecasts(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (forecast: ForecastResponse) => {
    setEditingForecast(forecast);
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
    if (!editingForecast) return;
    setSubmitting(true);
    try {
      await update_forecast(editingForecast.id, editForm);
      setShowEditModal(false);
      setEditingForecast(null);
      setToast('Forecast updated successfully');
      loadForecasts(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this forecast?')) return;
    try {
      await delete_forecast(id);
      setToast('Forecast deleted successfully');
      loadForecasts(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (forecast: ForecastResponse, newStatus: ForecastStatus) => {
    try {
      await update_forecast(forecast.id, { status: newStatus });
      setToast('Status updated');
      loadForecasts(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (value: number, currency: string) => `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', in_review: 'pill-blue', approved: 'pill-green', archived: 'pill-gray-dark' };
    return map[status] || 'pill-gray';
  };
  const columns: Column<ForecastResponse>[] = [
    { key: 'forecast_number', header: 'Forecast #' },
    { key: 'name', header: 'Name' },
    { key: 'business_unit', header: 'Business Unit' },
    { key: 'forecast_date', header: 'Forecast Date', render: v => formatDate(String(v)) },
    { key: 'target_value', header: 'Target Value', render: (v, row) => formatCurrency(Number(v), row.currency) },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <select
          className={`pill ${getStatusPillClass(String(v))}`}
          value={String(v)}
          onChange={e => handleStatusChange(row, e.target.value as ForecastStatus)}
          onClick={e => e.stopPropagation()}
          style={{ border: 'none', cursor: 'pointer', background: 'inherit' }}
        >
          {FORECAST_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    { key: 'version_count', header: 'Versions' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Forecasts</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Forecast</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search forecasts..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {FORECAST_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Business Unit"
          value={filters.business_unit || ''}
          onChange={e => handleFilterChange('business_unit', e.target.value)}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <div className="card-body" style={{ color: 'var(--color-error)' }}>{error}</div>
        ) : (
          <>
            <DataTable
              data={forecasts}
              columns={columns}
              onRowClick={row => navigate(`/forecasts/${row.id}`)}
              actions={row => (
                <div className="actions">
                  <button className="icon-btn" onClick={() => navigate(`/forecasts/${row.id}`)} title="View">👁️</button>
                  <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </div>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => p - 1)} disabled={page === 1}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Forecast</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Business Unit</label>
                <input type="text" className="form-input" value={createForm.business_unit} onChange={e => setCreateForm(f => ({ ...f, business_unit: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Forecast Date</label>
                <input type="date" className="form-input" value={createForm.forecast_date} onChange={e => setCreateForm(f => ({ ...f, forecast_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Target Value</label>
                <input type="number" className="form-input" value={createForm.target_value} onChange={e => setCreateForm(f => ({ ...f, target_value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Currency</label>
                <input type="text" className="form-input" value={createForm.currency || 'USD'} maxLength={3} onChange={e => setCreateForm(f => ({ ...f, currency: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingForecast && (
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}