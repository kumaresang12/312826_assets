import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_patient, update_patient, get_clinical_notes, create_clinical_note, get_tasks, create_task, get_medications, create_medication, get_departments, get_staff } from '../api-client';
import { NOTE_TYPE_OPTIONS, TASK_PRIORITY_OPTIONS, MEDICATION_ROUTE_OPTIONS, TASK_STATUS_OPTIONS, PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import type { PatientResponse, PatientUpdate, ClinicalNoteResponse, ClinicalNoteCreate, TaskResponse, TaskCreate, MedicationResponse, MedicationCreate, DepartmentResponse, StaffResponse, NoteType, TaskPriority, MedicationRoute, TaskStatus, PatientStatus, Gender } from '../types';
export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<PatientResponse | null>(null);
  const [notes, setNotes] = useState<ClinicalNoteResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [medications, setMedications] = useState<MedicationResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [staff, setStaff] = useState<StaffResponse[]>([]);
  const [activeTab, setActiveTab] = useState<'notes' | 'tasks' | 'medications'>('notes');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMedModal, setShowMedModal] = useState(false);
  const [editForm, setEditForm] = useState<PatientUpdate>({});
  const [noteForm, setNoteForm] = useState<ClinicalNoteCreate>({ patient_id: '', note_type: 'progress', content: '' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ patient_id: '', assigned_to_id: '', title: '', priority: 'medium' });
  const [medForm, setMedForm] = useState<MedicationCreate>({ patient_id: '', medication_name: '', dosage: '', route: 'oral', frequency: '', start_date: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [p, depts, staffRes] = await Promise.all([get_patient(id), get_departments({ page_size: 100 }), get_staff({ page_size: 100 })]);
        setPatient(p);
        setDepartments(depts.items);
        setStaff(staffRes.items);
        setEditForm({
          first_name: p.first_name, last_name: p.last_name, date_of_birth: p.date_of_birth, gender: p.gender,
          department_id: p.department_id, assigned_doctor_id: p.assigned_doctor_id, room_number: p.room_number,
          bed_number: p.bed_number, diagnosis: p.diagnosis, allergies: p.allergies, status: p.status,
          emergency_contact_name: p.emergency_contact_name, emergency_contact_phone: p.emergency_contact_phone
        });
        noteForm.patient_id = id;
        taskForm.patient_id = id;
        medForm.patient_id = id;
        const [notesRes, tasksRes, medsRes] = await Promise.all([
          get_clinical_notes({ patient_id: id }), get_tasks({ patient_id: id }), get_medications({ patient_id: id })
        ]);
        setNotes(notesRes.items);
        setTasks(tasksRes.items);
        setMedications(medsRes.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const loadNotes = async () => { if (id) { const res = await get_clinical_notes({ patient_id: id }); setNotes(res.items); } };
  const loadTasks = async () => { if (id) { const res = await get_tasks({ patient_id: id }); setTasks(res.items); } };
  const loadMeds = async () => { if (id) { const res = await get_medications({ patient_id: id }); setMedications(res.items); } };
  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try { await update_patient(id, editForm); const p = await get_patient(id); setPatient(p); setShowEditModal(false); setToast('Patient updated'); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleNoteSubmit = async () => {
    setSaving(true);
    try { await create_clinical_note({ ...noteForm, patient_id: id! }); setShowNoteModal(false); loadNotes(); setToast('Note added'); setNoteForm({ patient_id: id!, note_type: 'progress', content: '' }); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleTaskSubmit = async () => {
    setSaving(true);
    try { await create_task({ ...taskForm, patient_id: id! }); setShowTaskModal(false); loadTasks(); setToast('Task added'); setTaskForm({ patient_id: id!, assigned_to_id: '', title: '', priority: 'medium' }); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleMedSubmit = async () => {
    setSaving(true);
    try { await create_medication({ ...medForm, patient_id: id! }); setShowMedModal(false); loadMeds(); setToast('Medication added'); setMedForm({ patient_id: id!, medication_name: '', dosage: '', route: 'oral', frequency: '', start_date: '' }); }
    catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const statusPillClass = (status: PatientStatus) => status === 'admitted' ? 'pill pill-green' : status === 'discharged' ? 'pill pill-gray' : 'pill pill-blue';
  const taskStatusPill = (status: TaskStatus) => status === 'assigned' ? 'pill pill-yellow' : status === 'in_progress' ? 'pill pill-blue' : status === 'completed' ? 'pill pill-green' : 'pill pill-purple';
  const priorityPill = (p: TaskPriority) => p === 'low' ? 'pill pill-gray' : p === 'medium' ? 'pill pill-blue' : p === 'high' ? 'pill pill-orange' : 'pill pill-red';
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!patient) return <div className="empty-state">Patient not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{patient.first_name} {patient.last_name}</h1>
          <span className={statusPillClass(patient.status)}>{patient.status}</span>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Patient</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">MRN</div><div className="detail-value">{patient.mrn}</div></div>
          <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{patient.date_of_birth}</div></div>
          <div className="detail-item"><div className="detail-label">Gender</div><div className="detail-value">{patient.gender}</div></div>
          <div className="detail-item"><div className="detail-label">Department</div><div className="detail-value">{patient.department_name}</div></div>
          <div className="detail-item"><div className="detail-label">Room/Bed</div><div className="detail-value">{patient.room_number || '-'}/{patient.bed_number || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned Doctor</div><div className="detail-value">{patient.assigned_doctor_name || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Admission Date</div><div className="detail-value">{patient.admission_date ? new Date(patient.admission_date).toLocaleDateString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Diagnosis</div><div className="detail-value">{patient.diagnosis || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Allergies</div><div className="detail-value">{patient.allergies || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Emergency Contact</div><div className="detail-value">{patient.emergency_contact_name || '-'} {patient.emergency_contact_phone ? `(${patient.emergency_contact_phone})` : ''}</div></div>
        </div>
      </div>
      <div className="tabs">
        <div className={`tab ${activeTab === 'notes' ? 'active' : ''}`} onClick={() => setActiveTab('notes')}>Clinical Notes ({notes.length})</div>
        <div className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>Tasks ({tasks.length})</div>
        <div className={`tab ${activeTab === 'medications' ? 'active' : ''}`} onClick={() => setActiveTab('medications')}>Medications ({medications.length})</div>
      </div>
      {activeTab === 'notes' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button className="btn btn-primary" onClick={() => setShowNoteModal(true)}>+ Add Note</button>
          </div>
          {notes.length === 0 ? <div className="empty-state">No clinical notes found</div> : notes.map(n => (
            <div key={n.id} style={{ borderBottom: '1px solid var(--gray-200)', padding: '1rem 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className="pill pill-blue">{n.note_type}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{new Date(n.created_at).toLocaleString()} by {n.author_name}</span>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{n.content}</p>
              {n.is_signed && <span className="pill pill-green" style={{ marginTop: '0.5rem' }}>Signed</span>}
            </div>
          ))}
        </div>
      )}
      {activeTab === 'tasks' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
          </div>
          {tasks.length === 0 ? <div className="empty-state">No tasks found</div> : (
            <table className="data-table">
              <thead><tr><th>Title</th><th>Priority</th><th>Status</th><th>Assigned To</th><th>Due Date</th></tr></thead>
              <tbody>
                {tasks.map(t => (
                  <tr key={t.id}>
                    <td>{t.title} {t.is_overdue && <span className="pill pill-red">Overdue</span>}</td>
                    <td><span className={priorityPill(t.priority)}>{t.priority}</span></td>
                    <td><span className={taskStatusPill(t.status)}>{t.status}</span></td>
                    <td>{t.assigned_to_name}</td>
                    <td>{t.due_date ? new Date(t.due_date).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {activeTab === 'medications' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <button className="btn btn-primary" onClick={() => setShowMedModal(true)}>+ Add Medication</button>
          </div>
          {medications.length === 0 ? <div className="empty-state">No medications found</div> : (
            <table className="data-table">
              <thead><tr><th>Medication</th><th>Dosage</th><th>Route</th><th>Frequency</th><th>Status</th></tr></thead>
              <tbody>
                {medications.map(m => (
                  <tr key={m.id}>
                    <td>{m.medication_name} {m.is_high_risk && <span className="high-risk-icon">⚠️</span>}</td>
                    <td>{m.dosage}</td>
                    <td>{m.route}</td>
                    <td>{m.frequency}</td>
                    <td><span className={`pill ${m.status === 'active' ? 'pill-green' : m.status === 'discontinued' ? 'pill-red' : 'pill-gray'}`}>{m.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Patient</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">First Name</label><input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Last Name</label><input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PatientStatus }))}>{PATIENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Department</label><select className="form-select" value={editForm.department_id || ''} onChange={e => setEditForm(f => ({ ...f, department_id: e.target.value }))}>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned Doctor</label><select className="form-select" value={editForm.assigned_doctor_id || ''} onChange={e => setEditForm(f => ({ ...f, assigned_doctor_id: e.target.value || null }))}><option value="">None</option>{staff.filter(s => s.role === 'doctor').map(d => <option key={d.id} value={d.id}>{d.first_name} {d.last_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Room Number</label><input className="form-input" value={editForm.room_number || ''} onChange={e => setEditForm(f => ({ ...f, room_number: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Bed Number</label><input className="form-input" value={editForm.bed_number || ''} onChange={e => setEditForm(f => ({ ...f, bed_number: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Diagnosis</label><textarea className="form-textarea" value={editForm.diagnosis || ''} onChange={e => setEditForm(f => ({ ...f, diagnosis: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Allergies</label><textarea className="form-textarea" value={editForm.allergies || ''} onChange={e => setEditForm(f => ({ ...f, allergies: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleEditSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showNoteModal && (
        <div className="modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Clinical Note</h2><button className="modal-close" onClick={() => setShowNoteModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Note Type</label><select className="form-select" value={noteForm.note_type} onChange={e => setNoteForm(f => ({ ...f, note_type: e.target.value as NoteType }))}>{NOTE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Content</label><textarea className="form-textarea" value={noteForm.content} onChange={e => setNoteForm(f => ({ ...f, content: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowNoteModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleNoteSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Task</h2><button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Assigned To</label><select className="form-select" value={taskForm.assigned_to_id} onChange={e => setTaskForm(f => ({ ...f, assigned_to_id: e.target.value }))}><option value="">Select...</option>{staff.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="datetime-local" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleTaskSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showMedModal && (
        <div className="modal-overlay" onClick={() => setShowMedModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Medication</h2><button className="modal-close" onClick={() => setShowMedModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Medication Name</label><input className="form-input" value={medForm.medication_name} onChange={e => setMedForm(f => ({ ...f, medication_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Dosage</label><input className="form-input" value={medForm.dosage} onChange={e => setMedForm(f => ({ ...f, dosage: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Route</label><select className="form-select" value={medForm.route} onChange={e => setMedForm(f => ({ ...f, route: e.target.value as MedicationRoute }))}>{MEDICATION_ROUTE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Frequency</label><input className="form-input" value={medForm.frequency} onChange={e => setMedForm(f => ({ ...f, frequency: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Start Date</label><input type="datetime-local" className="form-input" value={medForm.start_date} onChange={e => setMedForm(f => ({ ...f, start_date: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">End Date</label><input type="datetime-local" className="form-input" value={medForm.end_date || ''} onChange={e => setMedForm(f => ({ ...f, end_date: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label">Instructions</label><textarea className="form-textarea" value={medForm.instructions || ''} onChange={e => setMedForm(f => ({ ...f, instructions: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={medForm.is_high_risk || false} onChange={e => setMedForm(f => ({ ...f, is_high_risk: e.target.checked }))} /><span>High Risk Medication</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowMedModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleMedSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}