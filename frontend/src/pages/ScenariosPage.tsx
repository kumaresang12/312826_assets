import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_scenarios, create_scenario, update_scenario, delete_scenario } from '../api-client';
import type { ScenarioResponse, ScenarioListParams, UpdateScenarioInput, ScenarioType, ScenarioStatus } from '../types';
import { SCENARIO_TYPE_OPTIONS, SCENARIO_STATUS_OPTIONS } from '../types';

function getTypePill(type: string) {
  const map: Record<string, string> = { jmeter: 'pill-purple', postman: 'pill-orange', har: 'pill-teal' };
  return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
}

function getStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', validated: 'pill-green', invalid: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ScenariosPage() {
  const navigate = useNavigate();
  const [scenarios, setScenarios] = useState<ScenarioResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ScenarioListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<ScenarioResponse | null>(null);
  const [createForm, setCreateForm] = useState({ name: '', description: '', type: 'jmeter' as ScenarioType });
  const [editForm, setEditForm] = useState<UpdateScenarioInput>({ name: '', description: '' });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async (params: ScenarioListParams) => {
    setLoading(true);
    try {
      const data = await list_scenarios({ ...params, page, page_size: 20 });
      setScenarios(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300);
  };

  const handleCreate = async () => {
    if (!createForm.name || !selectedFile) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', createForm.name);
      formData.append('type', createForm.type);
      if (createForm.description) formData.append('description', createForm.description);
      formData.append('file', selectedFile);
      await create_scenario(formData);
      setShowCreate(false);
      setCreateForm({ name: '', description: '', type: 'jmeter' });
      setSelectedFile(null);
      setToast('Scenario created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_scenario(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Scenario updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this scenario?')) return;
    try {
      await delete_scenario(id);
      setToast('Scenario deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (scenario: ScenarioResponse) => {
    setEditForm({ name: scenario.name, description: scenario.description || '' });
    setShowEdit(scenario);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Scenarios</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Upload Scenario</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.type || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, type: (e.target.value || undefined) as ScenarioType | undefined })); }}
        >
          <option value="">All Types</option>
          {SCENARIO_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ScenarioStatus | undefined })); }}
        >
          <option value="">All Statuses</option>
          {SCENARIO_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>
        ) : scenarios.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No scenarios found</div>
            <p>Upload a test scenario to get started</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>+ Upload Scenario</button>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>File Size</th>
                    <th>Endpoints</th>
                    <th>Executions</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {scenarios.map((s) => (
                    <tr key={s.id}>
                      <td>{s.name}</td>
                      <td>{getTypePill(s.type)}</td>
                      <td>{getStatusPill(s.status)}</td>
                      <td>{formatFileSize(s.file_size)}</td>
                      <td>{s.endpoint_count ?? '-'}</td>
                      <td>{s.execution_count}</td>
                      <td>{new Date(s.created_at).toLocaleDateString()}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/scenarios/${s.id}`)}>View</button>
                          <button className="btn btn-icon" onClick={() => openEdit(s)} title="Edit">✏️</button>
                          <button className="btn btn-icon" onClick={() => handleDelete(s.id)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <div className="pagination-info">Showing {scenarios.length} of {total} scenarios</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Upload Scenario</h2>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={createForm.description}
                onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Type *</label>
              <select
                className="form-select"
                value={createForm.type}
                onChange={(e) => setCreateForm((f) => ({ ...f, type: e.target.value as ScenarioType }))}
              >
                {SCENARIO_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">File *</label>
              <div
                className="file-drop"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('dragover'); }}
                onDragLeave={(e) => e.currentTarget.classList.remove('dragover')}
                onDrop={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove('dragover');
                  if (e.dataTransfer.files[0]) setSelectedFile(e.dataTransfer.files[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={(e) => { if (e.target.files?.[0]) setSelectedFile(e.target.files[0]); }}
                />
                {selectedFile ? <p>📄 {selectedFile.name}</p> : <p>Click or drag file here</p>}
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !selectedFile}>
                {submitting ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Scenario</h2>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}