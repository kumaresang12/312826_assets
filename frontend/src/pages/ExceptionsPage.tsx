import { useState, useEffect } from 'react';
import { list_exceptions, list_onboardings, create_exception, update_exception, delete_exception, resolve_exception, escalate_exception } from '../api-client';
import type { ExceptionResponse, ExceptionCreate, ExceptionUpdate, ExceptionListParams, OnboardingResponse } from '../types';
import { EXCEPTION_STATUS_OPTIONS, SEVERITY_OPTIONS, CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const severityPill = (s: string) => {
  const colors: Record<string, string> = { P1: 'pill-red', P2: 'pill-orange', P3: 'pill-yellow', P4: 'pill-blue', P5: 'pill-gray' };
  return <span className={`pill ${colors[s] || 'pill-gray'}`}>{s}</span>;
};
const statusPill = (status: string) => {
  const colors: Record<string, string> = { open: 'pill-red', investigating: 'pill-orange', resolved: 'pill-green', escalated: 'pill-purple' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
};
export default function ExceptionsPage() {
  const [items, setItems] = useState<ExceptionResponse[]>([]);
  const [onboardings, setOnboardings] = useState<OnboardingResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExceptionListParams>({ status: '', severity: '', category: '', search: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [editItem, setEditItem] = useState<ExceptionResponse | null>(null);
  const [selectedItem, setSelectedItem] = useState<ExceptionResponse | null>(null);
  const [form, setForm] = useState<ExceptionCreate>({ onboarding_id: '', title: '', category: 'document', severity: 'P3' });
  const [resolveNotes, setResolveNotes] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [escalateTo, setEscalateTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: ExceptionListParams) => {
    setLoading(true);
    try {
      const [res, obRes] = await Promise.all([list_exceptions(params), list_onboardings({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setOnboardings(obRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ onboarding_id: '', title: '', category: 'document', severity: 'P3' });
    setShowModal(true);
  };
  const openEdit = (item: ExceptionResponse) => {
    setEditItem(item);
    setForm({
      onboarding_id: item.onboarding_id, title: item.title, description: item.description,
      category: item.category, severity: item.severity,
      assigned_to_name: item.assigned_to_name, assigned_to_email: item.assigned_to_email
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_exception(editItem.id, form as ExceptionUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Exception updated');
      } else {
        const created = await create_exception(form);
        setItems([created, ...items]);
        showToast('Exception created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this exception?')) return;
    try {
      await delete_exception(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Exception deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openResolve = (item: ExceptionResponse) => {
    setSelectedItem(item);
    setResolveNotes('');
    setShowResolveModal(true);
  };
  const handleResolve = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const updated = await resolve_exception(selectedItem.id, { resolution_notes: resolveNotes });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setShowResolveModal(false);
      showToast('Exception resolved');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const openEscalate = (item: ExceptionResponse) => {
    setSelectedItem(item);
    setEscalateReason('');
    setEscalateTo('');
    setShowEscalateModal(true);
  };
  const handleEscalate = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const updated = await escalate_exception(selectedItem.id, { escalation_reason: escalateReason, escalate_to: escalateTo || undefined });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      setShowEscalateModal(false);
      showToast('Exception escalated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleSeverityChange = async (item: ExceptionResponse, newSeverity: string) => {
    try {
      const updated = await update_exception(item.id, { severity: newSeverity as ExceptionResponse['severity'] });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<ExceptionResponse>[] = [
    { key: 'exception_number', header: 'ID' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'title', header: 'Title' },
    { key: 'category', header: 'Category', render: (v) => <span>{String(v).replace('_', ' ')}</span> },
    { key: 'severity', header: 'Severity', render: (_, row) => (
      <select className="filter-select" value={row.severity} onChange={e => handleSeverityChange(row, e.target.value)} onClick={e => e.stopPropagation()}>
        {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'status', header: 'Status', render: (v) => statusPill(String(v)) },
    { key: 'assigned_to_name', header: 'Assigned To' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exceptions</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Exception</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
          <option value="">All Status</option>
          {EXCEPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: e.target.value, page: 1 }))}>
          <option value="">All Severity</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.category || ''} onChange={e => setFilters(f => ({ ...f, category: e.target.value, page: 1 }))}>
          <option value="">All Category</option>
          {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                {row.status !== 'resolved' && (
                  <button className="btn btn-sm btn-secondary" onClick={() => openResolve(row)}>Resolve</button>
                )}
                {row.status !== 'escalated' && row.status !== 'resolved' && (
                  <button className="btn btn-sm btn-secondary" onClick={() => openEscalate(row)}>Escalate</button>
                )}
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
            )}
          />
        )}
        {!loading && total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Exception' : 'New Exception'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Onboarding</label>
                  <select className="form-select" value={form.onboarding_id} onChange={e => setForm({ ...form, onboarding_id: e.target.value })}>
                    <option value="">Select...</option>
                    {onboardings.map(o => <option key={o.id} value={o.id}>{o.employee_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Category</label><select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as ExceptionCreate['category'] })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Severity</label><select className="form-select" value={form.severity} onChange={e => setForm({ ...form, severity: e.target.value as ExceptionCreate['severity'] })}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To Name</label><input className="form-input" value={form.assigned_to_name || ''} onChange={e => setForm({ ...form, assigned_to_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assigned To Email</label><input type="email" className="form-input" value={form.assigned_to_email || ''} onChange={e => setForm({ ...form, assigned_to_email: e.target.value })} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showResolveModal && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Resolve Exception</h2><button className="modal-close" onClick={() => setShowResolveModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Resolution Notes</label><textarea className="form-textarea" value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} placeholder="Describe how this was resolved..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowResolveModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleResolve} disabled={saving || !resolveNotes}>{saving ? 'Resolving...' : 'Resolve'}</button></div>
          </div>
        </div>
      )}
      {showEscalateModal && (
        <div className="modal-overlay" onClick={() => setShowEscalateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Escalate Exception</h2><button className="modal-close" onClick={() => setShowEscalateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Escalation Reason</label><textarea className="form-textarea" value={escalateReason} onChange={e => setEscalateReason(e.target.value)} placeholder="Why is this being escalated..." /></div>
              <div className="form-group"><label className="form-label">Escalate To</label><input className="form-input" value={escalateTo} onChange={e => setEscalateTo(e.target.value)} placeholder="Name or team..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEscalate} disabled={saving || !escalateReason}>{saving ? 'Escalating...' : 'Escalate'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}