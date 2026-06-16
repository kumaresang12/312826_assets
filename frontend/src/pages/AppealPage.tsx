import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_denials, update_denial } from '../api-client';
import type { Denial, DenialListParams } from '../types';
import { DENIAL_STATUS_OPTIONS, DENIAL_REASON_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

interface UpdateDenialForm {
  status?: 'new' | 'under_review' | 'appealed' | 'resolved' | 'written_off';
  resolution_date?: string;
}

export default function AppealPage() {
  const navigate = useNavigate();
  const [appeals, setAppeals] = useState<Denial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DenialListParams>({});
  const [editingAppeal, setEditingAppeal] = useState<Denial | null>(null);
  const [editForm, setEditForm] = useState<UpdateDenialForm>({});
  const [denialCodeFilter, setDenialCodeFilter] = useState<string>('');

  const loadAppeals = async (params: DenialListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await list_denials(params);
      setAppeals(response.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppeals(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleUpdate = async () => {
    if (!editingAppeal) return;
    try {
      await update_denial(editingAppeal.id, editForm);
      setToast('Appeal updated successfully');
      setEditingAppeal(null);
      setEditForm({});
      loadAppeals(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (appeal: Denial) => {
    setEditingAppeal(appeal);
    setEditForm({
      status: appeal.status,
      resolution_date: appeal.resolution_date || undefined
    });
  };

  const filteredAppeals = denialCodeFilter
    ? appeals.filter(a => a.denial_code === denialCodeFilter)
    : appeals;

  const columns: Column<Denial>[] = [
    { key: 'id', header: 'ID', render: (v) => String(v).slice(0, 8) },
    { key: 'claim_id', header: 'Claim ID', render: (v) => String(v).slice(0, 8) },
    { key: 'denial_code', header: 'Denial Code' },
    { key: 'status', header: 'Status' },
    { key: 'denial_date', header: 'Submitted', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'resolution_date', header: 'Resolved', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn-icon" onClick={() => navigate(`/appeals/${row.id}`)} title="View">👁</button>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Appeals</h1>
      </div>
      <div className="filters">
        <input
          type="text"
          placeholder="Filter by Claim ID"
          value={filters.claim_id || ''}
          onChange={(e) => setFilters({ ...filters, claim_id: e.target.value || undefined })}
        />
        <select
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as DenialListParams['status'] })}
        >
          <option value="">All Statuses</option>
          {DENIAL_STATUS_OPTIONS.map((s: string) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={denialCodeFilter}
          onChange={(e) => setDenialCodeFilter(e.target.value)}
        >
          <option value="">All Denial Codes</option>
          {DENIAL_REASON_OPTIONS.map((r: string) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && filteredAppeals.length === 0 && <div className="empty">No appeals found.</div>}
      {!loading && !error && filteredAppeals.length > 0 && <DataTable<Denial> data={filteredAppeals} columns={columns} keyField="id" />}
      {editingAppeal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Edit Appeal</h2>
            <div className="form-group">
              <label>Status</label>
              <select
                value={editForm.status || editingAppeal.status}
                onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UpdateDenialForm['status'] })}
              >
                {DENIAL_STATUS_OPTIONS.map((s: string) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Resolution Date</label>
              <input
                type="date"
                value={editForm.resolution_date || ''}
                onChange={(e) => setEditForm({ ...editForm, resolution_date: e.target.value || undefined })}
              />
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => setEditingAppeal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}