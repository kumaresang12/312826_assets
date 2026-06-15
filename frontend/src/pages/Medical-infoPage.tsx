import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_student, get_medical_info, update_medical_info } from '../api-client';
import type { StudentResponse, MedicalInfoResponse, MedicalInfoUpdate } from '../types';
import { BLOOD_TYPE_OPTIONS } from '../types';

export default function MedicalInfoPage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentResponse | null>(null);
  const [medical, setMedical] = useState<MedicalInfoResponse | null>(null);
  const [form, setForm] = useState<MedicalInfoUpdate>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!studentId) return;
      try {
        const [s, m] = await Promise.all([get_student(studentId), get_medical_info(studentId)]);
        setStudent(s);
        setMedical(m);
        setForm({ blood_type: m.blood_type as MedicalInfoUpdate['blood_type'], allergies: m.allergies || '', medications: m.medications || '', medical_conditions: m.medical_conditions || '', dietary_restrictions: m.dietary_restrictions || '', emergency_medical_consent: m.emergency_medical_consent, insurance_provider: m.insurance_provider || '', insurance_policy_number: m.insurance_policy_number || '', physician_name: m.physician_name || '', physician_phone: m.physician_phone || '' });
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [studentId]);

  const handleSave = async () => {
    if (!studentId) return;
    setSaving(true);
    try {
      const updated = await update_medical_info(studentId, form);
      setMedical(updated);
      setToast('Medical information saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Medical Information</h1>
        <p className="page-subtitle">{student?.full_name}</p>
      </div>
      <button className="btn btn-secondary" onClick={() => navigate(`/students/${studentId}/attendance`)} style={{ marginBottom: 20 }}>← Back</button>
      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Blood Type</label>
            <select className="select" value={form.blood_type || ''} onChange={(e) => setForm({ ...form, blood_type: e.target.value as MedicalInfoUpdate['blood_type'] })}>
              <option value="">Unknown</option>
              {BLOOD_TYPE_OPTIONS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="form-group">
            <div className="checkbox-group" style={{ paddingTop: 28 }}>
              <input type="checkbox" className="checkbox" checked={form.emergency_medical_consent || false} onChange={(e) => setForm({ ...form, emergency_medical_consent: e.target.checked })} />
              <span>Emergency Medical Consent</span>
            </div>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Allergies</label>
          <textarea className="textarea" value={form.allergies || ''} onChange={(e) => setForm({ ...form, allergies: e.target.value })} placeholder="List any allergies..." />
        </div>
        <div className="form-group">
          <label className="form-label">Medications</label>
          <textarea className="textarea" value={form.medications || ''} onChange={(e) => setForm({ ...form, medications: e.target.value })} placeholder="Current medications..." />
        </div>
        <div className="form-group">
          <label className="form-label">Medical Conditions</label>
          <textarea className="textarea" value={form.medical_conditions || ''} onChange={(e) => setForm({ ...form, medical_conditions: e.target.value })} placeholder="Any medical conditions..." />
        </div>
        <div className="form-group">
          <label className="form-label">Dietary Restrictions</label>
          <textarea className="textarea" value={form.dietary_restrictions || ''} onChange={(e) => setForm({ ...form, dietary_restrictions: e.target.value })} placeholder="Any dietary restrictions..." />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Insurance Provider</label>
            <input className="input" value={form.insurance_provider || ''} onChange={(e) => setForm({ ...form, insurance_provider: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Policy Number</label>
            <input className="input" value={form.insurance_policy_number || ''} onChange={(e) => setForm({ ...form, insurance_policy_number: e.target.value })} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Physician Name</label>
            <input className="input" value={form.physician_name || ''} onChange={(e) => setForm({ ...form, physician_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Physician Phone</label>
            <input className="input" value={form.physician_phone || ''} onChange={(e) => setForm({ ...form, physician_phone: e.target.value })} />
          </div>
        </div>
        <div style={{ marginTop: 20 }}>
          <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? 'Saving...' : 'Save Changes'}</button>
        </div>
        {medical && <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 16 }}>Last updated: {new Date(medical.updated_at).toLocaleString()}</p>}
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}