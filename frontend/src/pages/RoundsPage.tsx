import { useState, useEffect } from 'react';
import { list_rounds, create_round, update_round, delete_round, list_patients } from '../api-client';
import type { RoundResponse, RoundCreate, RoundUpdate, RoundListParams, PatientResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RoundsPage() {
  const [rounds, setRounds] = useState<RoundResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RoundListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editRound, setEditRound] = useState<RoundResponse | null>(null);
  const [form, setForm] = useState<RoundCreate>({ patient_id: '', nurse_name: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', abnormal_findings: false });
  const loadData = async () => {
    setLoading(true);
    try {
      const [roundData, patientData] = await Promise.all([
        list_rounds(filters),
        list_patients({ status: 'admitted', page_size: 100 }),
      ]);
      setRounds(roundData.items);
      setTotal(roundData.total);
      setPatients(patientData.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_round(form);
      setShowModal(false);
      setForm({ patient_id: '', nurse_name: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', abnormal_findings: false });
      setToast('Round recorded');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editRound) return;
    const update: RoundUpdate = { temperature: form.temperature, blood_pressure_systolic: form.blood_pressure_systolic, blood_pressure_diastolic: form.blood_pressure_diastolic, heart_rate: form.heart_rate, respiratory_rate: form.respiratory_rate, oxygen_saturation: form.oxygen_saturation, pain_level: form.pain_level, assessment_notes: form.assessment_notes, abnormal_findings: form.abnormal_findings };
    try {
      await update_round(editRound.id, update);
      setEditRound(null);
      setToast('Round updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this round?')) return;
    try {
      await delete_round(id);
      setToast('Round deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleString();
  const columns: Column<RoundResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'nurse_name', header: 'Nurse' },
    { key: 'round_time', header: 'Time', render: v => formatDate(String(v)) },
    { key: 'blood_pressure', header: 'BP', render: v => v || '-' },
    { key: 'heart_rate', header: 'HR', render: v => v !== null ? `${v} bpm` : '-' },
    { key: 'oxygen_saturation', header: 'SpO2', render: v => v !== null ? `${v}%` : '-' },
    { key: 'abnormal_findings', header: 'Findings', render: v => <span className={`pill ${v ? 'pill-missed' : 'pill-vacant'}`}>{v ? 'Abnormal' : 'Normal'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={e => { e.stopPropagation(); setEditRound(row); setForm({ patient_id: row.patient_id, nurse_name: row.nurse_name, temperature: row.temperature, blood_pressure_systolic: row.blood_pressure_systolic, blood_pressure_diastolic: row.blood_pressure_diastolic, heart_rate: row.heart_rate, respiratory_rate: row.respiratory_rate, oxygen_saturation: row.oxygen_saturation, pain_level: row.pain_level, assessment_notes: row.assessment_notes || '', abnormal_findings: row.abnormal_findings }); }}>✏️</button>
        <button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Nurse Rounds</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Record Round</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Patient</label>
          <select value={filters.patient_id || ''} onChange={e => setFilters({ ...filters, patient_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Patients</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group"><label>Nurse Name</label><input type="text" value={filters.nurse_name || ''} onChange={e => setFilters({ ...filters, nurse_name: e.target.value || undefined, page: 1 })} /></div>
        <div className="filter-group"><label>Date From</label><input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} /></div>
        <div className="filter-group"><label>Date To</label><input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} /></div>
        <button className="btn btn-secondary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>Apply</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={rounds} columns={columns} />}
        <div className="pagination">
          <span className="pagination-info">Showing {rounds.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={rounds.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {(showModal || editRound) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditRound(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editRound ? 'Edit Round' : 'Record Round'}</h2>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditRound(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editRound && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="required">Patient</label>
                    <select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                      <option value="">Select patient</option>
                      {patients.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label className="required">Nurse Name</label><input type="text" value={form.nurse_name} onChange={e => setForm({ ...form, nurse_name: e.target.value })} /></div>
                </div>
              )}
              <div className="form-row">
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={form.temperature ?? ''} onChange={e => setForm({ ...form, temperature: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={form.heart_rate ?? ''} onChange={e => setForm({ ...form, heart_rate: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" value={form.blood_pressure_systolic ?? ''} onChange={e => setForm({ ...form, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" value={form.blood_pressure_diastolic ?? ''} onChange={e => setForm({ ...form, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Respiratory Rate</label><input type="number" value={form.respiratory_rate ?? ''} onChange={e => setForm({ ...form, respiratory_rate: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>O2 Saturation (%)</label><input type="number" value={form.oxygen_saturation ?? ''} onChange={e => setForm({ ...form, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-group">
                <label>Pain Level (0-10)</label>
                <select value={form.pain_level ?? ''} onChange={e => setForm({ ...form, pain_level: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">Not assessed</option>
                  {[0,1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Assessment Notes</label><textarea value={form.assessment_notes || ''} onChange={e => setForm({ ...form, assessment_notes: e.target.value })} /></div>
              <div className="form-group"><label><input type="checkbox" checked={form.abnormal_findings} onChange={e => setForm({ ...form, abnormal_findings: e.target.checked })} /> Abnormal Findings</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditRound(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editRound ? handleUpdate : handleCreate}>{editRound ? 'Update' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}