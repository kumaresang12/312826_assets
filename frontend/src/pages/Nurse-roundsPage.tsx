import { useState, useEffect } from 'react';
import { list_nurse_rounds, create_nurse_round, update_nurse_round, delete_nurse_round, list_patients } from '../api-client';
import type { NurseRoundResponse, NurseRoundCreate, NurseRoundUpdate, NurseRoundListParams, PatientResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function NurseRoundsPage() {
  const [rounds, setRounds] = useState<NurseRoundResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<NurseRoundListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingRound, setEditingRound] = useState<NurseRoundResponse | null>(null);
  const [form, setForm] = useState<NurseRoundCreate>({ patient_id: '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', has_abnormal_findings: false });
  const [toast, setToast] = useState<string | null>(null);
  const loadRounds = async () => {
    setLoading(true);
    try {
      const data = await list_nurse_rounds(filters);
      setRounds(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadPatients = async () => {
    try {
      const data = await list_patients({ status: 'admitted', page_size: 100 });
      setPatients(data.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadRounds(); }, [filters]);
  useEffect(() => { loadPatients(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_nurse_round(form);
      setShowModal(false);
      setForm({ patient_id: '', nurse_name: '', round_time: '', temperature: null, blood_pressure_systolic: null, blood_pressure_diastolic: null, heart_rate: null, respiratory_rate: null, oxygen_saturation: null, pain_level: null, assessment_notes: '', has_abnormal_findings: false });
      setToast('Round recorded');
      loadRounds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingRound) return;
    try {
      const updateData: NurseRoundUpdate = { temperature: editingRound.temperature, blood_pressure_systolic: editingRound.blood_pressure_systolic, blood_pressure_diastolic: editingRound.blood_pressure_diastolic, heart_rate: editingRound.heart_rate, respiratory_rate: editingRound.respiratory_rate, oxygen_saturation: editingRound.oxygen_saturation, pain_level: editingRound.pain_level, assessment_notes: editingRound.assessment_notes, has_abnormal_findings: editingRound.has_abnormal_findings };
      await update_nurse_round(editingRound.id, updateData);
      setEditingRound(null);
      setToast('Round updated');
      loadRounds();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this round record?')) return;
    try {
      await delete_nurse_round(id);
      setToast('Round deleted');
      loadRounds();
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<NurseRoundResponse>[] = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'nurse_name', header: 'Nurse' },
    { key: 'round_time', header: 'Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'temperature', header: 'Temp', render: v => v ?? '-' },
    { key: 'heart_rate', header: 'HR', render: v => v ?? '-' },
    { key: 'blood_pressure_systolic', header: 'BP', render: (_, row) => row.blood_pressure_systolic && row.blood_pressure_diastolic ? `${row.blood_pressure_systolic}/${row.blood_pressure_diastolic}` : '-' },
    { key: 'oxygen_saturation', header: 'SpO2', render: v => v ? `${v}%` : '-' },
    { key: 'pain_level', header: 'Pain', render: v => v ?? '-' },
    { key: 'has_abnormal_findings', header: 'Abnormal', render: v => v ? <span className="abnormal-indicator" /> : '-' },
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
            {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Abnormal Only</label>
          <input type="checkbox" checked={filters.has_abnormal_findings || false} onChange={e => setFilters({ ...filters, has_abnormal_findings: e.target.checked || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Date From</label>
          <input type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Date To</label>
          <input type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={rounds} columns={columns} actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => setEditingRound(row)}>✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {rounds.length} of {total}</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
              <button className="btn btn-sm btn-secondary" disabled={rounds.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Record Nurse Round</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Patient *</label><select value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name}</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label>Nurse Name *</label><input value={form.nurse_name} onChange={e => setForm({ ...form, nurse_name: e.target.value })} /></div>
                <div className="form-group"><label>Round Time *</label><input type="datetime-local" value={form.round_time} onChange={e => setForm({ ...form, round_time: e.target.value })} /></div>
              </div>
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
                <div className="form-group"><label>SpO2 (%)</label><input type="number" value={form.oxygen_saturation ?? ''} onChange={e => setForm({ ...form, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-group"><label>Pain Level (0-10)</label><select value={form.pain_level ?? ''} onChange={e => setForm({ ...form, pain_level: e.target.value ? Number(e.target.value) : null })}><option value="">-</option>{[0,1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              <div className="form-group"><label>Assessment Notes</label><textarea value={form.assessment_notes || ''} onChange={e => setForm({ ...form, assessment_notes: e.target.value })} /></div>
              <div className="form-group checkbox-group"><input type="checkbox" checked={form.has_abnormal_findings || false} onChange={e => setForm({ ...form, has_abnormal_findings: e.target.checked })} /><label>Abnormal Findings</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Record</button></div>
          </div>
        </div>
      )}
      {editingRound && (
        <div className="modal-overlay" onClick={() => setEditingRound(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Round</h2><button className="modal-close" onClick={() => setEditingRound(null)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Temperature (°F)</label><input type="number" step="0.1" value={editingRound.temperature ?? ''} onChange={e => setEditingRound({ ...editingRound, temperature: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Heart Rate</label><input type="number" value={editingRound.heart_rate ?? ''} onChange={e => setEditingRound({ ...editingRound, heart_rate: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>BP Systolic</label><input type="number" value={editingRound.blood_pressure_systolic ?? ''} onChange={e => setEditingRound({ ...editingRound, blood_pressure_systolic: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>BP Diastolic</label><input type="number" value={editingRound.blood_pressure_diastolic ?? ''} onChange={e => setEditingRound({ ...editingRound, blood_pressure_diastolic: e.target.value ? Number(e.target.value) : null })} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label>SpO2 (%)</label><input type="number" value={editingRound.oxygen_saturation ?? ''} onChange={e => setEditingRound({ ...editingRound, oxygen_saturation: e.target.value ? Number(e.target.value) : null })} /></div>
                <div className="form-group"><label>Pain Level</label><select value={editingRound.pain_level ?? ''} onChange={e => setEditingRound({ ...editingRound, pain_level: e.target.value ? Number(e.target.value) : null })}><option value="">-</option>{[0,1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Assessment Notes</label><textarea value={editingRound.assessment_notes || ''} onChange={e => setEditingRound({ ...editingRound, assessment_notes: e.target.value })} /></div>
              <div className="form-group checkbox-group"><input type="checkbox" checked={editingRound.has_abnormal_findings} onChange={e => setEditingRound({ ...editingRound, has_abnormal_findings: e.target.checked })} /><label>Abnormal Findings</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingRound(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}