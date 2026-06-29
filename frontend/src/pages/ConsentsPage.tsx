import { useState, useEffect } from 'react';
import { list_consents, create_consent, update_consent, revoke_consent, list_students } from '../api-client';
import type { ConsentResponse, ConsentCreate, ConsentUpdate, ConsentListParams, ConsentStatus, DataCategory, StudentResponse } from '../types';
import { CONSENT_STATUS_OPTIONS, DATA_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ConsentsPage() {
  const [consents, setConsents] = useState<ConsentResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ConsentListParams>({ page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedConsent, setSelectedConsent] = useState<ConsentResponse | null>(null);
  const [createForm, setCreateForm] = useState<ConsentCreate>({ student_id: '', third_party_name: '', third_party_email: '', data_categories: [], expires_at: '' });
  const [editForm, setEditForm] = useState<ConsentUpdate>({});
  const [revokeReason, setRevokeReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async (params: ConsentListParams) => {
    setLoading(true);
    try {
      const [cData, sData] = await Promise.all([list_consents(params), list_students({ page_size: 100 })]);
      setConsents(cData.items);
      setTotal(cData.total);
      setStudents(sData.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const toggleCategory = (cat: DataCategory, form: 'create' | 'edit') => {
    if (form === 'create') {
      setCreateForm(f => ({
        ...f,
        data_categories: f.data_categories.includes(cat) ? f.data_categories.filter(c => c !== cat) : [...f.data_categories, cat],
      }));
    } else {
      setEditForm(f => ({
        ...f,
        data_categories: (f.data_categories || []).includes(cat) ? (f.data_categories || []).filter(c => c !== cat) : [...(f.data_categories || []), cat],
      }));
    }
  };
  const openCreate = () => {
    setCreateForm({ student_id: students[0]?.id || '', third_party_name: '', third_party_email: '', data_categories: [], expires_at: '' });
    setShowCreateModal(true);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_consent(createForm);
      setConsents(c => [created, ...c]);
      setTotal(t => t + 1);
      setShowCreateModal(false);
      showToast('Consent created', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openEdit = (c: ConsentResponse) => {
    setSelectedConsent(c);
    setEditForm({ data_categories: c.data_categories as DataCategory[], expires_at: c.expires_at.slice(0, 16) });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!selectedConsent) return;
    setSaving(true);
    try {
      const updated = await update_consent(selectedConsent.id, editForm);
      setConsents(c => c.map(x => x.id === updated.id ? updated : x));
      setShowEditModal(false);
      showToast('Consent updated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openRevoke = (c: ConsentResponse) => {
    setSelectedConsent(c);
    setRevokeReason('');
    setShowRevokeModal(true);
  };
  const handleRevoke = async () => {
    if (!selectedConsent) return;
    setSaving(true);
    try {
      const updated = await revoke_consent(selectedConsent.id, revokeReason);
      setConsents(c => c.map(x => x.id === updated.id ? updated : x));
      setShowRevokeModal(false);
      showToast('Consent revoked', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openDetail = (c: ConsentResponse) => {
    setSelectedConsent(c);
    setShowDetailModal(true);
  };
  const getStatusPill = (status: ConsentStatus) => {
    const map: Record<ConsentStatus, string> = { active: 'pill-green', revoked: 'pill-red', expired: 'pill-gray' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const columns: Column<ConsentResponse>[] = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'third_party_name', header: 'Third Party' },
    { key: 'data_categories', header: 'Categories', render: v => (
      <div className="category-pills">{(v as string[]).slice(0, 3).map(c => <span key={c} className="category-pill">{c.replace('_', ' ')}</span>)}{(v as string[]).length > 3 && <span className="category-pill">+{(v as string[]).length - 3}</span>}</div>
    )},
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ConsentStatus) },
    { key: 'expires_at', header: 'Expires', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn-icon" title="View" onClick={() => openDetail(row)}>👁</button>
        {row.status === 'active' && <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>}
        {row.status === 'active' && <button className="btn-icon" title="Revoke" onClick={() => openRevoke(row)}>⊗</button>}
      </div>
    )},
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Consents</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Consent</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ConsentStatus || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {CONSENT_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={consents} columns={columns} keyField="id" loading={loading} emptyMessage="No consents found" />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {consents.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Add Consent</h3><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Student</label>
                <select className="form-select" value={createForm.student_id} onChange={e => setCreateForm({ ...createForm, student_id: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label required">Third Party Name</label><input className="form-input" value={createForm.third_party_name} onChange={e => setCreateForm({ ...createForm, third_party_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Third Party Email</label><input className="form-input" type="email" value={createForm.third_party_email} onChange={e => setCreateForm({ ...createForm, third_party_email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Data Categories</label>
                <div className="checkbox-group">{DATA_CATEGORY_OPTIONS.map(c => (
                  <label key={c} className="checkbox-label"><input type="checkbox" checked={createForm.data_categories.includes(c)} onChange={() => toggleCategory(c, 'create')} />{c.replace('_', ' ')}</label>
                ))}</div>
              </div>
              <div className="form-group"><label className="form-label">Purpose</label><textarea className="form-textarea" value={createForm.purpose || ''} onChange={e => setCreateForm({ ...createForm, purpose: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Expires At</label><input className="form-input" type="datetime-local" value={createForm.expires_at} onChange={e => setCreateForm({ ...createForm, expires_at: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || !createForm.student_id || createForm.data_categories.length === 0} onClick={handleCreate}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedConsent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Consent</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Data Categories</label>
                <div className="checkbox-group">{DATA_CATEGORY_OPTIONS.map(c => (
                  <label key={c} className="checkbox-label"><input type="checkbox" checked={(editForm.data_categories || []).includes(c)} onChange={() => toggleCategory(c, 'edit')} />{c.replace('_', ' ')}</label>
                ))}</div>
              </div>
              <div className="form-group"><label className="form-label">Expires At</label><input className="form-input" type="datetime-local" value={editForm.expires_at || ''} onChange={e => setEditForm({ ...editForm, expires_at: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleEdit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showRevokeModal && selectedConsent && (
        <div className="modal-overlay" onClick={() => setShowRevokeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Revoke Consent</h3><button className="modal-close" onClick={() => setShowRevokeModal(false)}>×</button></div>
            <div className="modal-body">
              <p>Are you sure you want to revoke consent for <strong>{selectedConsent.third_party_name}</strong>?</p>
              <div className="form-group" style={{ marginTop: '1rem' }}><label className="form-label required">Revocation Reason</label><textarea className="form-textarea" value={revokeReason} onChange={e => setRevokeReason(e.target.value)} placeholder="Enter reason for revocation..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRevokeModal(false)}>Cancel</button><button className="btn btn-danger" disabled={saving || !revokeReason.trim()} onClick={handleRevoke}>{saving ? 'Revoking...' : 'Revoke'}</button></div>
          </div>
        </div>
      )}
      {showDetailModal && selectedConsent && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Consent Details</h3><button className="modal-close" onClick={() => setShowDetailModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><label>Student</label><p>{selectedConsent.student_name}</p></div>
                <div className="detail-item"><label>Third Party</label><p>{selectedConsent.third_party_name}</p></div>
                <div className="detail-item"><label>Email</label><p>{selectedConsent.third_party_email}</p></div>
                <div className="detail-item"><label>Status</label><p>{getStatusPill(selectedConsent.status)}</p></div>
                <div className="detail-item"><label>Categories</label><p><div className="category-pills">{selectedConsent.data_categories.map(c => <span key={c} className="category-pill">{c.replace('_', ' ')}</span>)}</div></p></div>
                {selectedConsent.purpose && <div className="detail-item"><label>Purpose</label><p>{selectedConsent.purpose}</p></div>}
                <div className="detail-item"><label>Expires</label><p>{new Date(selectedConsent.expires_at).toLocaleString()}</p></div>
                <div className="detail-item"><label>Created</label><p>{new Date(selectedConsent.created_at).toLocaleString()}</p></div>
                {selectedConsent.revoked_at && <div className="detail-item"><label>Revoked At</label><p>{new Date(selectedConsent.revoked_at).toLocaleString()}</p></div>}
                {selectedConsent.revocation_reason && <div className="detail-item"><label>Revocation Reason</label><p>{selectedConsent.revocation_reason}</p></div>}
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}