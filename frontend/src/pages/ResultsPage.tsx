import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_results, create_result_publication, update_result_publication, delete_result_publication } from '../api-client'
import type { ResultPublicationResponse, ResultPublicationRequest, ResultsListParams } from '../types'
import type { Column } from '../components/DataTable'
import { STATUS_OPTIONS } from '../types'

export default function ResultsPage() {
  const [results, setResults] = useState<ResultPublicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ResultsListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingResult, setEditingResult] = useState<ResultPublicationResponse | null>(null);
  const [form, setForm] = useState<ResultPublicationRequest>({ title: '', exam_date: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadResults = async () => {
    setLoading(true);
    try {
      const data = await get_results(filters);
      setResults(data.data);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [filters]);

  const handleFilterChange = (field: keyof ResultsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }));
  };

  const resetForm = () => {
    setForm({ title: '', exam_date: '' });
    setEditingResult(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading('create');
    try {
      const newResult = await create_result_publication(form);
      setResults(prev => [newResult, ...prev]);
      setShowCreateModal(false);
      resetForm();
      setToast('Result publication created successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEdit = (result: ResultPublicationResponse) => {
    setEditingResult(result);
    setForm({
      title: result.title,
      description: result.description,
      exam_date: result.exam_date,
      cutoff_general: result.cutoff_general,
      cutoff_obc: result.cutoff_obc,
      cutoff_sc: result.cutoff_sc,
      cutoff_st: result.cutoff_st
    });
    setShowCreateModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResult) return;
    
    setActionLoading('update');
    try {
      const updatedResult = await update_result_publication(editingResult.id, form);
      setResults(prev => prev.map(r => r.id === editingResult.id ? updatedResult : r));
      setShowCreateModal(false);
      resetForm();
      setToast('Result publication updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this result publication?')) return;
    
    setActionLoading(id);
    try {
      await delete_result_publication(id);
      setResults(prev => prev.filter(r => r.id !== id));
      setToast('Result publication deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleFormChange = (field: keyof ResultPublicationRequest, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const columns: Column<ResultPublicationResponse>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'exam_date',
      header: 'Exam Date',
      render: (value: ResultPublicationResponse[keyof ResultPublicationResponse]) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value: ResultPublicationResponse[keyof ResultPublicationResponse]) => (
        <span className={`status-badge status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'total_students', header: 'Total Students' },
    { key: 'validation_errors', header: 'Validation Errors' },
    {
      key: 'published_at',
      header: 'Published At',
      render: (value: ResultPublicationResponse[keyof ResultPublicationResponse]) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: ResultPublicationResponse[keyof ResultPublicationResponse], row: ResultPublicationResponse) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
            disabled={actionLoading === row.id}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-error" 
            onClick={() => handleDelete(row.id)}
            disabled={actionLoading === row.id}
          >
            {actionLoading === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Results Management</h1>
        <p className="page-subtitle">Manage exam result publications and their lifecycle</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Page Size</label>
          <select
            className="form-select"
            value={filters.page_size || 20}
            onChange={(e) => handleFilterChange('page_size', e.target.value)}
          >
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + New Result Publication
        </button>
      </div>

      <div className="card">
        <DataTable
          data={results}
          columns={columns}
          loading={loading}
          emptyMessage="No result publications found"
        />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingResult ? 'Edit Result Publication' : 'Create Result Publication'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={editingResult ? handleUpdate : handleCreate}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => handleFormChange('title', e.target.value)}
                  maxLength={200}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => handleFormChange('description', e.target.value)}
                  maxLength={1000}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Exam Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.exam_date}
                  onChange={(e) => handleFormChange('exam_date', e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Cutoff General</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.cutoff_general || ''}
                    onChange={(e) => handleFormChange('cutoff_general', Number(e.target.value))}
                    min={0}
                    max={720}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cutoff OBC</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.cutoff_obc || ''}
                    onChange={(e) => handleFormChange('cutoff_obc', Number(e.target.value))}
                    min={0}
                    max={720}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cutoff SC</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.cutoff_sc || ''}
                    onChange={(e) => handleFormChange('cutoff_sc', Number(e.target.value))}
                    min={0}
                    max={720}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cutoff ST</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.cutoff_st || ''}
                    onChange={(e) => handleFormChange('cutoff_st', Number(e.target.value))}
                    min={0}
                    max={720}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={actionLoading === 'create' || actionLoading === 'update'}
                >
                  {actionLoading ? 'Saving...' : (editingResult ? 'Update' : 'Create')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}