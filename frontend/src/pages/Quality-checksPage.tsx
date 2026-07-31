import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_quality_checks, create_quality_check, update_quality_check, delete_quality_check, list_defect_codes, list_work_orders } from '../api-client';
import type { QualityCheckResponse, QualityCheckCreate, QualityCheckUpdate, QualityCheckListParams, DefectCodeResponse, WorkOrderResponse } from '../types';
import { QUALITY_RESULT_OPTIONS, DEFECT_SEVERITY_OPTIONS, DISPOSITION_OPTIONS } from '../types';

export default function QualityChecksPage() {
  const [items, setItems] = useState<QualityCheckResponse[]>([]);
  const [defectCodes, setDefectCodes] = useState<DefectCodeResponse[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityCheckListParams>({ result: '', defect_severity: '', disposition: '' });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<QualityCheckResponse | null>(null);
  const [createForm, setCreateForm] = useState<QualityCheckCreate>({ work_order_id: '', inspector_id: '', checkpoint_id: '', result: 'Pass', defect_code_id: null, defect_severity: null, disposition: null, notes: '' });
  const [editForm, setEditForm] = useState<QualityCheckUpdate>({});

  const loadData = async (params: QualityCheckListParams = filters) => {
    setLoading(true);
    setError(null);
    try {
      const [checksRes, defectsRes, woRes] = await Promise.all([
        list_quality_checks(params),
        list_defect_codes({ is_active: true }),
        list_work_orders({ status: 'Active' })
      ]);
      setItems(checksRes.items);
      setDefectCodes(defectsRes.items);
      setWorkOrders(woRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof QualityCheckListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreate = async () => {
    try {
      await create_quality_check(createForm);
      setShowCreateModal(false);
      setCreateForm({ work_order_id: '', inspector_id: '', checkpoint_id: '', result: 'Pass', defect_code_id: null, defect_severity: null, disposition: null, notes: '' });
      setToast('Quality check created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!selectedItem) return;
    try {
      await update_quality_check(selectedItem.id, editForm);
      setShowEditModal(false);
      setToast('Quality check updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (item: QualityCheckResponse) => {
    if (!window.confirm('Delete this quality check?')) return;
    try {
      await delete_quality_check(item.id);
      setToast('Quality check deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (item: QualityCheckResponse) => {
    setSelectedItem(item);
    setEditForm({ result: item.result, defect_code_id: item.defect_code_id, defect_severity: item.defect_severity, disposition: item.disposition, notes: item.notes });
    setShowEditModal(true);
  };

  const getResultClass = (r: string) => {
    switch (r) {
      case 'Pass': return 'pill-green';
      case 'Fail': return 'pill-red';
      case 'Conditional': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };

  const columns: Column<QualityCheckResponse>[] = [
    { key: 'wo_number', header: 'WO Number' },
    { key: 'checkpoint_id', header: 'Checkpoint' },
    { key: 'inspector_id', header: 'Inspector' },
    { key: 'timestamp', header: 'Time', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill ${getResultClass(String(v))}`}>{String(v)}</span> },
    { key: 'defect_code', header: 'Defect Code', render: (v) => String(v || '-') },
    { key: 'defect_severity', header: 'Severity', render: (v) => String(v || '-') },
    { key: 'disposition', header: 'Disposition', render: (v) => String(v || '-') }
  ];

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Quality Checks</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="icon-btn" onClick={() => loadData()} title="Refresh">
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h5M20 20v-5h-5"/><path d="M20.49 9A9 9 0 005.64 5.64L4 4m16 16l-1.64-1.64A9 9 0 019 20.49"/></svg>
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Quality Check</button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Result</label>
              <select value={filters.result || ''} onChange={(e) => handleFilterChange('result', e.target.value)}>
                <option value="">All</option>
                {QUALITY_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Severity</label>
              <select value={filters.defect_severity || ''} onChange={(e) => handleFilterChange('defect_severity', e.target.value)}>
                <option value="">All</option>
                {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Disposition</label>
              <select value={filters.disposition || ''} onChange={(e) => handleFilterChange('disposition', e.target.value)}>
                <option value="">All</option>
                {DISPOSITION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
            <DataTable<QualityCheckResponse>
              data={items}
              columns={columns}
              emptyMessage="No quality checks recorded"
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(row)} title="Delete">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </>
              )}
            />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">New Quality Check</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Work Order</label>
                <select className="form-input" value={createForm.work_order_id} onChange={(e) => setCreateForm({ ...createForm, work_order_id: e.target.value })}>
                  <option value="">Select...</option>
                  {workOrders.map(wo => <option key={wo.id} value={wo.id}>{wo.wo_number}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Inspector ID</label>
                  <input className="form-input" value={createForm.inspector_id} onChange={(e) => setCreateForm({ ...createForm, inspector_id: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Checkpoint ID</label>
                  <input className="form-input" value={createForm.checkpoint_id} onChange={(e) => setCreateForm({ ...createForm, checkpoint_id: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Result</label>
                <select className="form-input" value={createForm.result} onChange={(e) => setCreateForm({ ...createForm, result: e.target.value as typeof QUALITY_RESULT_OPTIONS[number] })}>
                  {QUALITY_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {createForm.result !== 'Pass' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Defect Code</label>
                    <select className="form-input" value={createForm.defect_code_id || ''} onChange={(e) => setCreateForm({ ...createForm, defect_code_id: e.target.value || null })}>
                      <option value="">Select...</option>
                      {defectCodes.map(d => <option key={d.id} value={d.id}>{d.code} - {d.description}</option>)}
                    </select>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Severity</label>
                      <select className="form-input" value={createForm.defect_severity || ''} onChange={(e) => setCreateForm({ ...createForm, defect_severity: (e.target.value || null) as typeof DEFECT_SEVERITY_OPTIONS[number] | null })}>
                        <option value="">Select...</option>
                        {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Disposition</label>
                      <select className="form-input" value={createForm.disposition || ''} onChange={(e) => setCreateForm({ ...createForm, disposition: (e.target.value || null) as typeof DISPOSITION_OPTIONS[number] | null })}>
                        <option value="">Select...</option>
                        {DISPOSITION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Quality Check</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-input" value={editForm.result || ''} onChange={(e) => setEditForm({ ...editForm, result: e.target.value as typeof QUALITY_RESULT_OPTIONS[number] })}>
                  {QUALITY_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Defect Code</label>
                <select className="form-input" value={editForm.defect_code_id || ''} onChange={(e) => setEditForm({ ...editForm, defect_code_id: e.target.value || null })}>
                  <option value="">Select...</option>
                  {defectCodes.map(d => <option key={d.id} value={d.id}>{d.code} - {d.description}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="form-input" value={editForm.defect_severity || ''} onChange={(e) => setEditForm({ ...editForm, defect_severity: (e.target.value || null) as typeof DEFECT_SEVERITY_OPTIONS[number] | null })}>
                    <option value="">Select...</option>
                    {DEFECT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Disposition</label>
                  <select className="form-input" value={editForm.disposition || ''} onChange={(e) => setEditForm({ ...editForm, disposition: (e.target.value || null) as typeof DISPOSITION_OPTIONS[number] | null })}>
                    <option value="">Select...</option>
                    {DISPOSITION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-input" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}