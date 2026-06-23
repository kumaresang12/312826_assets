import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_medication_orders, list_patients, list_encounters, create_medication_order, update_medication_order, delete_medication_order, verify_medication_order } from '../api-client';
import type { MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderListParams, MedicationVerification, PatientResponse, EncounterResponse } from '../types';
import { MEDICATION_STATUS_OPTIONS, ROUTE_OPTIONS, VERIFICATION_ACTION_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MedicationsPage() {
  const [searchParams] = useSearchParams();
  const [medications, setMedications] = useState<MedicationOrderResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [encounters, setEncounters] = useState<EncounterResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as MedicationOrderListParams['status'] | null;
  const [filters, setFilters] = useState<MedicationOrderListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editMed, setEditMed] = useState<MedicationOrderResponse | null>(null);
  const [selectedMed, setSelectedMed] = useState<MedicationOrderResponse | null>(null);
  const [form, setForm] = useState<MedicationOrderCreate>({ patient_id: '', encounter_id: '', medication_name: '', dosage: '', route: 'ORAL', frequency: '' });
  const [verifyForm, setVerifyForm] = useState<MedicationVerification>({ verified_by: '', verification_action: 'APPROVE' });
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const loadData = async (params: MedicationOrderListParams) => {
    setLoading(true);
    try {
      const [mRes, pRes, eRes] = await Promise.all([list_medication_orders(params), list_patients({ page_size: 100 }), list_encounters({ page_size: 100 })]);
      setMedications(mRes.items);
      setTotal(mRes.total);
      setPage(mRes.page);
      setTotalPages(mRes.total_pages);
      setPatients(pRes.items);
      setEncounters(eRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handlePatientFilter = (value: string) => {
    setFilters((f) => ({ ...f, patient_id: value || undefined, page: 1 }));
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value === 'ALL' ? undefined : value as MedicationOrderListParams['status'], page: 1 }));
  };
  const openCreate = () => {
    setEditMed(null);
    setSelectedPatientId('');
    setForm({ patient_id: '', encounter_id: '', medication_name: '', dosage: '', route: 'ORAL', frequency: '' });
    setShowModal(true);
  };
  const openEdit = (m: MedicationOrderResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditMed(m);
    setSelectedPatientId(m.patient_id);
    setForm({ patient_id: m.patient_id, encounter_id: m.encounter_id, medication_name: m.medication_name, rxnorm_code: m.rxnorm_code, dosage: m.dosage, dosage_unit: m.dosage_unit, route: m.route, frequency: m.frequency, instructions: m.instructions, ordering_physician: m.ordering_physician });
    setShowModal(true);
  };
  const openVerify = (m: MedicationOrderResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedMed(m);
    setVerifyForm({ verified_by: '', verification_action: 'APPROVE' });
    setShowVerifyModal(true);
  };
  const openDetail = (m: MedicationOrderResponse) => {
    setSelectedMed(m);
    setShowDetailModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editMed) {
        const updateData: MedicationOrderUpdate = { dosage: form.dosage, dosage_unit: form.dosage_unit, route: form.route, frequency: form.frequency, instructions: form.instructions };
        await update_medication_order(editMed.id, updateData);
        setToast('Medication updated');
      } else {
        await create_medication_order(form);
        setToast('Medication order created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleVerify = async () => {
    if (!selectedMed) return;
    try {
      await verify_medication_order(selectedMed.id, verifyForm);
      setToast(`Medication ${verifyForm.verification_action === 'APPROVE' ? 'approved' : 'rejected'}`);
      setShowVerifyModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (m: MedicationOrderResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete medication order for ${m.medication_name}?`)) return;
    try {
      await delete_medication_order(m.id);
      setToast('Medication order deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const classes: Record<string, string> = { PENDING: 'pill pill-orange', VERIFIED: 'pill pill-blue', ACTIVE: 'pill pill-green', COMPLETED: 'pill pill-gray', DISCONTINUED: 'pill pill-red', CANCELLED: 'pill pill-gray' };
    return <span className={classes[status] || 'pill pill-gray'}>{status}</span>;
  };
  const filteredEncounters = selectedPatientId ? encounters.filter((e) => e.patient_id === selectedPatientId) : encounters;
  const columns: Column<MedicationOrderResponse>[] = [
    { key: 'medication_name', header: 'Medication', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        {row.has_allergy_alert && <span className="allergy-alert tooltip" data-tooltip={row.allergy_alert_message || 'Allergy alert'} title={row.allergy_alert_message || ''}>⚠️</span>}
        {String(v)}
      </div>
    )},
    { key: 'patient_name', header: 'Patient' },
    { key: 'dosage', header: 'Dosage', render: (v, row) => `${v}${row.dosage_unit ? ' ' + row.dosage_unit : ''}` },
    { key: 'route', header: 'Route' },
    { key: 'frequency', header: 'Frequency' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Ordered', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={(e) => openEdit(row, e)} title="Edit">✏️</button>
        {row.status === 'PENDING' && <button className="icon-btn" onClick={(e) => openVerify(row, e)} title="Verify" style={{ color: 'var(--blue)' }}>✓</button>}
        {row.status === 'PENDING' && <button className="icon-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medication Orders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Order</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.patient_id || ''} onChange={(e) => handlePatientFilter(e.target.value)}>
          <option value="">All Patients</option>
          {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
        </select>
        <select className="filter-select" value={filters.status || 'ALL'} onChange={(e) => handleStatusFilter(e.target.value)}>
          <option value="ALL">All Status</option>
          {MEDICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={medications} columns={columns} keyField="id" onRowClick={(row) => openDetail(row)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editMed ? 'Edit Medication Order' : 'New Medication Order'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editMed && (
                <>
                  <div className="form-group">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select className="form-select" value={selectedPatientId} onChange={(e) => { setSelectedPatientId(e.target.value); setForm({ ...form, patient_id: e.target.value, encounter_id: '' }); }}>
                      <option value="">Select Patient</option>
                      {patients.map((p) => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Encounter <span className="required">*</span></label>
                    <select className="form-select" value={form.encounter_id} onChange={(e) => setForm({ ...form, encounter_id: e.target.value })} disabled={!selectedPatientId}>
                      <option value="">Select Encounter</option>
                      {filteredEncounters.map((enc) => <option key={enc.id} value={enc.id}>{new Date(enc.encounter_date).toLocaleDateString()} - {enc.chief_complaint}</option>)}
                    </select>
                  </div>
                </>
              )}
              <div className="form-group">
                <label className="form-label">Medication Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.medication_name} onChange={(e) => setForm({ ...form, medication_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">RxNorm Code</label>
                  <input type="text" className="form-input" value={form.rxnorm_code || ''} onChange={(e) => setForm({ ...form, rxnorm_code: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Route <span className="required">*</span></label>
                  <select className="form-select" value={form.route} onChange={(e) => setForm({ ...form, route: e.target.value as MedicationOrderCreate['route'] })}>
                    {ROUTE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Dosage <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Dosage Unit</label>
                  <input type="text" className="form-input" value={form.dosage_unit || ''} onChange={(e) => setForm({ ...form, dosage_unit: e.target.value || null })} placeholder="mg, mL, etc." />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Frequency <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} placeholder="e.g., BID, TID, Q8H" />
              </div>
              <div className="form-group">
                <label className="form-label">Instructions</label>
                <textarea className="form-textarea" value={form.instructions || ''} onChange={(e) => setForm({ ...form, instructions: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Ordering Physician</label>
                <input type="text" className="form-input" value={form.ordering_physician || ''} onChange={(e) => setForm({ ...form, ordering_physician: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editMed ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showVerifyModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Verify Medication Order</h3>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}><strong>Medication:</strong> {selectedMed.medication_name} {selectedMed.dosage} {selectedMed.dosage_unit}</p>
              <p style={{ marginBottom: '1rem' }}><strong>Patient:</strong> {selectedMed.patient_name}</p>
              {selectedMed.has_allergy_alert && (
                <div className="error" style={{ marginBottom: '1rem' }}>
                  ⚠️ <strong>Allergy Alert:</strong> {selectedMed.allergy_alert_message}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Verified By <span className="required">*</span></label>
                <input type="text" className="form-input" value={verifyForm.verified_by} onChange={(e) => setVerifyForm({ ...verifyForm, verified_by: e.target.value })} placeholder="Pharmacist name" />
              </div>
              <div className="form-group">
                <label className="form-label">Action <span className="required">*</span></label>
                <select className="form-select" value={verifyForm.verification_action} onChange={(e) => setVerifyForm({ ...verifyForm, verification_action: e.target.value as MedicationVerification['verification_action'] })}>
                  {VERIFICATION_ACTION_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={verifyForm.verification_notes || ''} onChange={(e) => setVerifyForm({ ...verifyForm, verification_notes: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleVerify}>Submit</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedMed && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Medication Details</h3>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {selectedMed.has_allergy_alert && (
                <div className="error" style={{ marginBottom: '1rem' }}>
                  ⚠️ <strong>Allergy Alert:</strong> {selectedMed.allergy_alert_message}
                </div>
              )}
              <div className="detail-row"><span className="detail-label">Medication</span><span className="detail-value">{selectedMed.medication_name}</span></div>
              <div className="detail-row"><span className="detail-label">RxNorm Code</span><span className="detail-value">{selectedMed.rxnorm_code || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Dosage</span><span className="detail-value">{selectedMed.dosage} {selectedMed.dosage_unit || ''}</span></div>
              <div className="detail-row"><span className="detail-label">Route</span><span className="detail-value">{selectedMed.route}</span></div>
              <div className="detail-row"><span className="detail-label">Frequency</span><span className="detail-value">{selectedMed.frequency}</span></div>
              <div className="detail-row"><span className="detail-label">Patient</span><span className="detail-value">{selectedMed.patient_name}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getStatusPill(selectedMed.status)}</span></div>
              <div className="detail-row"><span className="detail-label">Instructions</span><span className="detail-value">{selectedMed.instructions || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Ordering Physician</span><span className="detail-value">{selectedMed.ordering_physician || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{selectedMed.start_date ? new Date(selectedMed.start_date).toLocaleDateString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">End Date</span><span className="detail-value">{selectedMed.end_date ? new Date(selectedMed.end_date).toLocaleDateString() : '-'}</span></div>
              {selectedMed.verified_by && (
                <>
                  <div className="detail-row"><span className="detail-label">Verified By</span><span className="detail-value">{selectedMed.verified_by}</span></div>
                  <div className="detail-row"><span className="detail-label">Verified At</span><span className="detail-value">{selectedMed.verified_at ? new Date(selectedMed.verified_at).toLocaleString() : '-'}</span></div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}