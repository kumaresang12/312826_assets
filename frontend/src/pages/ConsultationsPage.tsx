import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_consultations, create_consultation, update_consultation, delete_consultation, list_patients } from '../api-client';
import type { ConsultationResponse, ConsultationCreate, ConsultationUpdate, ConsultationListParams, PatientResponse } from '../types';
import { CONSULTATION_STATUS_OPTIONS, VISIT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ConsultationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [consultations, setConsultations] = useState<ConsultationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ConsultationListParams>({ page: 1, page_size: 20, status: searchParams.get('status') as ConsultationListParams['status'] || undefined, date_from: searchParams.get('date_from') || undefined, date_to: searchParams.get('date_to') || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ConsultationResponse | null>(null);
  const [form, setForm] = useState<ConsultationCreate>({ patient_id: '', visit_type: 'routine', chief_complaint: '' });
  const [toast, setToast] = useState<string | null>(null);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const loadData = async (p: ConsultationListParams) => {
    setLoading(true);
    try {
      const data = await list_consultations(p);
      setConsultations(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    const loadPatients = async () => { try { const p = await list_patients({ page_size: 100 }); setPatients(p.items); } catch (e) { console.error(e); } };
    loadPatients();
  }, []);
  const openCreate = () => { setEditItem(null); setForm({ patient_id: '', visit_type: 'routine', chief_complaint: '' }); setShowModal(true); };
  const openEdit = (c: ConsultationResponse) => { setEditItem(c); setShowModal(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const upd: ConsultationUpdate = { chief_complaint: form.chief_complaint };
        await update_consultation(editItem.id, upd);
        setToast('Consultation updated');
      } else {
        await create_consultation(form);
        setToast('Consultation created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this consultation?')) return;
    try { await delete_consultation(id); setToast('Consultation deleted'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (id: string, status: ConsultationUpdate['status']) => {
    try { await update_consultation(id, { status }); setToast('Status updated'); loadData(filters); }
    catch (e) { setToast((e as Error).message); }
  };
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { scheduled: 'pill-blue', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
  };
  const getVisitPill = (t: string) => {
    const c: Record<string, string> = { new_patient: 'pill-purple', follow_up: 'pill-blue', urgent: 'pill-red', routine: 'pill-gray' };
    return <span className={`pill ${c[t] || 'pill-gray'}`}>{t.replace('_', ' ')}</span>;
  };
  const columns: Column<ConsultationResponse>[] = [
    { key: 'consultation_number', header: 'Consultation #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'visit_type', header: 'Visit Type', render: v => getVisitPill(String(v)) },
    { key: 'chief_complaint', header: 'Chief Complaint', render: v => String(v || '').substring(0, 40) + (String(v || '').length > 40 ? '...' : '') },
    { key: 'scheduled_at', header: 'Scheduled At', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'status', header: 'Status', render: (v, r) => (
      <select value={String(v)} onChange={e => { e.stopPropagation(); handleStatusChange(r.id, e.target.value as ConsultationUpdate['status']); }} onClick={e => e.stopPropagation()} style={{ padding: '0.25rem' }}>
        {CONSULTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(r)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Consultations</h1><button className="btn btn-primary" onClick={openCreate}>+ New Consultation</button></div>
      <div className="card">
        <div className="filters">
          <div className="filter-group"><label>Patient</label><select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}><option value="">All</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
          <div className="filter-group"><label>Status</label><select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ConsultationListParams['status'] || undefined, page: 1 })}><option value="">All</option>{CONSULTATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
          <div className="filter-group"><label>Visit Type</label><select value={filters.visit_type || ''} onChange={e => setFilters({ ...filters, visit_type: e.target.value as ConsultationListParams['visit_type'] || undefined, page: 1 })}><option value="">All</option>{VISIT_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.replace('_', ' ')}</option>)}</select></div>
          <div className="filter-group"><label>From</label><input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} /></div>
          <div className="filter-group"><label>To</label><input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} /></div>
        </div>
        <DataTable data={consultations} columns={columns} loading={loading} onRowClick={r => navigate(`/consultations/${r.id}`)} emptyMessage="No consultations found." />
        <div className="pagination">
          <div className="pagination-info">Showing {consultations.length} of {total}</div>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={consultations.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Consultation' : 'New Consultation'}</h2><button className="icon-btn" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              {!editItem && <div className="form-group"><label className="required">Patient</label><select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}><option value="">Select...</option>{patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>}
              {!editItem && <div className="form-group"><label className="required">Visit Type</label><select value={form.visit_type} onChange={e => setForm({ ...form, visit_type: e.target.value as typeof form.visit_type })}>{VISIT_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.replace('_', ' ')}</option>)}</select></div>}
              <div className="form-group"><label className="required">Chief Complaint</label><textarea value={form.chief_complaint} onChange={e => setForm({ ...form, chief_complaint: e.target.value })} /></div>
              {!editItem && <div className="form-group"><label>Scheduled At</label><input type="datetime-local" value={form.scheduled_at || ''} onChange={e => setForm({ ...form, scheduled_at: e.target.value })} /></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}