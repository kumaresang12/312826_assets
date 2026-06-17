import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, assign_claim, update_claim_status, list_policyholders, list_users } from '../api-client';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimStatus, ClaimType, PolicyholderResponse, UserResponse } from '../types';

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ClaimResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClaimListParams>({ status: searchParams.get('status') as ClaimStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editing, setEditing] = useState<ClaimResponse | null>(null);
  const [selectedClaim, setSelectedClaim] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({ policyholder_id: '', claim_type: 'auto', loss_date: '', description: '' });
  const [assignUserId, setAssignUserId] = useState('');
  const [statusForm, setStatusForm] = useState<{ status: ClaimStatus; notes: string }>({ status: 'submitted', notes: '' });
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const res = await list_claims(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPolicyholders = async () => {
    try {
      const res = await list_policyholders({ page_size: 100 });
      setPolicyholders(res.items);
    } catch (e) { /* ignore */ }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items.filter(u => u.role === 'claims_processor' || u.role === 'underwriter'));
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { loadPolicyholders(); loadUsers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (amount: number | null) => amount != null ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';

  const getStatusPill = (status: ClaimStatus) => {
    const map: Record<ClaimStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', assigned: 'pill-purple', in_review: 'pill-orange',
      pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red',
      settlement_in_progress: 'pill-cyan', paid: 'pill-teal', closed: 'pill-gray'
    };
    return <span className={`pill ${map[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };

  const getTypeBadge = (type: ClaimType) => {
    const map: Record<ClaimType, string> = { auto: 'pill-blue', property: 'pill-purple', liability: 'pill-orange', health: 'pill-green' };
    return <span className={`badge ${map[type]}`}>{type}</span>;
  };

  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: (v) => getTypeBadge(v as ClaimType) },
    { key: 'loss_date', header: 'Loss Date', render: (v) => formatDate(String(v)) },
    { key: 'estimated_amount', header: 'Est. Amount', render: (v) => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <span style={{ cursor: 'pointer' }} onClick={(e) => { e.stopPropagation(); openStatusModal(row); }}>{getStatusPill(v as ClaimStatus)}</span>
    )},
    { key: 'assigned_to_name', header: 'Assigned To', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/claims/${row.id}`); }}>View</button>
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openAssignModal(row); }}>Assign</button>
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )},
  ];

  const openCreate = () => {
    setEditing(null);
    setForm({ policyholder_id: '', claim_type: 'auto', loss_date: '', description: '' });
    setShowModal(true);
  };

  const openEdit = (item: ClaimResponse) => {
    setEditing(item);
    setForm({ policyholder_id: item.policyholder_id, claim_type: item.claim_type, loss_date: item.loss_date, loss_location: item.loss_location || '', description: item.description, estimated_amount: item.estimated_amount || undefined });
    setShowModal(true);
  };

  const openAssignModal = (item: ClaimResponse) => {
    setSelectedClaim(item);
    setAssignUserId(item.assigned_to_id || '');
    setShowAssignModal(true);
  };

  const openStatusModal = (item: ClaimResponse) => {
    setSelectedClaim(item);
    setStatusForm({ status: item.status, notes: '' });
    setShowStatusModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editing) {
        const upd: ClaimUpdate = { loss_date: form.loss_date, loss_location: form.loss_location, description: form.description, estimated_amount: form.estimated_amount };
        await update_claim(editing.id, upd);
        setToast('Claim updated');
      } else {
        await create_claim(form);
        setToast('Claim created');
      }
      setShowModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedClaim || !assignUserId) return;
    setSubmitting(true);
    try {
      await assign_claim(selectedClaim.id, assignUserId);
      setToast('Claim assigned');
      setShowAssignModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedClaim) return;
    setSubmitting(true);
    try {
      await update_claim_status(selectedClaim.id, statusForm.status, statusForm.notes || undefined);
      setToast('Status updated');
      setShowStatusModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this claim?')) return;
    try {
      await delete_claim(id);
      setToast('Claim deleted');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Claim</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as ClaimStatus || undefined })}>
            <option value="">All Statuses</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.claim_type || ''} onChange={(e) => setFilters({ ...filters, claim_type: e.target.value as ClaimType || undefined })}>
            <option value="">All Types</option>
            {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="filter-select" value={filters.assigned_to_id || ''} onChange={(e) => setFilters({ ...filters, assigned_to_id: e.target.value || undefined })}>
            <option value="">All Assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Claim' : 'New Claim'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editing && (
                <div className="form-group">
                  <label className="form-label required">Policyholder</label>
                  <select className="form-select" value={form.policyholder_id} onChange={(e) => setForm({ ...form, policyholder_id: e.target.value })}>
                    <option value="">Select...</option>
                    {policyholders.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.policy_number})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Claim Type</label>
                <select className="form-select" value={form.claim_type} onChange={(e) => setForm({ ...form, claim_type: e.target.value as ClaimType })}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Loss Date</label>
                <input className="form-input" type="date" value={form.loss_date} onChange={(e) => setForm({ ...form, loss_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Loss Location</label>
                <input className="form-input" value={form.loss_location || ''} onChange={(e) => setForm({ ...form, loss_location: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Amount</label>
                <input className="form-input" type="number" step="0.01" value={form.estimated_amount || ''} onChange={(e) => setForm({ ...form, estimated_amount: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Assign Claim</span>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Assign To</label>
                <select className="form-select" value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)}>
                  <option value="">Select...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !assignUserId}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Update Status</span>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={statusForm.status} onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value as ClaimStatus })}>
                  {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={statusForm.notes} onChange={(e) => setStatusForm({ ...statusForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStatusUpdate} disabled={submitting}>{submitting ? 'Updating...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}