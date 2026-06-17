import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import {
  list_signoffs,
  list_migrations,
  create_signoff,
  update_signoff,
  delete_signoff
} from '../api-client';
import type {
  SignoffResponse,
  SignoffCreate,
  SignoffUpdate,
  SignoffListParams,
  MigrationResponse
} from '../types';
import { SIGNOFF_TYPE_OPTIONS, SIGNOFF_DECISION_OPTIONS } from '../types';

export default function SignoffsPage() {
  const [signoffs, setSignoffs] = useState<SignoffResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SignoffListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<SignoffResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<SignoffCreate>({
    migration_id: '',
    signoff_type: 'technical',
    approver_name: '',
    approver_email: '',
    comments: ''
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: SignoffListParams = {}) => {
    setLoading(true);
    try {
      const [sigs, migs] = await Promise.all([
        list_signoffs(params),
        list_migrations({ page_size: 100 })
      ]);
      setSignoffs(sigs.items);
      setMigrations(migs.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const openCreate = () => {
    setEditItem(null);
    setForm({
      migration_id: '',
      signoff_type: 'technical',
      approver_name: '',
      approver_email: '',
      comments: ''
    });
    setShowModal(true);
  };

  const openEdit = (item: SignoffResponse) => {
    setEditItem(item);
    setForm({
      migration_id: item.migration_id,
      signoff_type: item.signoff_type,
      approver_name: item.approver_name,
      approver_email: item.approver_email,
      comments: item.comments
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: SignoffUpdate = {
          approver_name: form.approver_name,
          approver_email: form.approver_email,
          comments: form.comments
        };
        await update_signoff(editItem.id, updateData);
        showToast('Sign-off updated', 'success');
      } else {
        await create_signoff(form);
        showToast('Sign-off created', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      await update_signoff(id, { decision });
      showToast(`Sign-off ${decision}`, 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this sign-off?')) return;
    try {
      await delete_signoff(id);
      showToast('Sign-off deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const getSignoffTypePill = (type: string) => {
    const colors: Record<string, string> = {
      technical: 'pill-blue', qa: 'pill-green', uat: 'pill-orange', go_nogo: 'pill-red'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const getDecisionPill = (decision: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${colors[decision] || 'pill-gray'}`}>{decision}</span>;
  };

  const columns: Column<SignoffResponse>[] = [
    { key: 'signoff_type', header: 'Type', render: (v) => getSignoffTypePill(String(v)) },
    { key: 'approver_name', header: 'Approver' },
    { key: 'decision', header: 'Decision', render: (v) => getDecisionPill(String(v)) },
    { key: 'signed_at', header: 'Signed At', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.decision === 'pending' && (
            <>
              <button className="btn btn-sm btn-success" onClick={() => handleDecision(row.id, 'approved')}>Approve</button>
              <button className="btn btn-sm btn-danger" onClick={() => handleDecision(row.id, 'rejected')}>Reject</button>
            </>
          )}
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sign-offs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Sign-off</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Migration</label>
          <select
            className="select"
            value={filters.migration_id || ''}
            onChange={e => setFilters(f => ({ ...f, migration_id: e.target.value || undefined }))}
          >
            <option value="">All Migrations</option>
            {migrations.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.signoff_type || ''}
            onChange={e => setFilters(f => ({ ...f, signoff_type: e.target.value as SignoffListParams['signoff_type'] || undefined }))}
          >
            <option value="">All Types</option>
            {SIGNOFF_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Decision</label>
          <select
            className="select"
            value={filters.decision || ''}
            onChange={e => setFilters(f => ({ ...f, decision: e.target.value as SignoffListParams['decision'] || undefined }))}
          >
            <option value="">All Decisions</option>
            {SIGNOFF_DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <DataTable data={signoffs} columns={columns} keyField="id" />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Sign-off' : 'New Sign-off'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <>
                  <div className="form-group">
                    <label className="form-label">Migration <span className="required">*</span></label>
                    <select
                      className="select form-input"
                      value={form.migration_id}
                      onChange={e => setForm(f => ({ ...f, migration_id: e.target.value }))}
                    >
                      <option value="">Select Migration</option>
                      {migrations.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sign-off Type <span className="required">*</span></label>
                    <select
                      className="select form-input"
                      value={form.signoff_type}
                      onChange={e => setForm(f => ({ ...f, signoff_type: e.target.value as SignoffCreate['signoff_type'] }))}
                    >
                      {SIGNOFF_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Approver Name <span className="required">*</span></label>
                <input type="text" className="input form-input" value={form.approver_name} onChange={e => setForm(f => ({ ...f, approver_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Approver Email</label>
                <input type="email" className="input form-input" value={form.approver_email || ''} onChange={e => setForm(f => ({ ...f, approver_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Comments</label>
                <textarea className="input form-input textarea" value={form.comments || ''} onChange={e => setForm(f => ({ ...f, comments: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}