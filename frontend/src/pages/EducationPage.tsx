import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_education_background, update_education_background } from '../api-client';
import type { EducationBackgroundResponse, UpdateEducationRequest, EducationLevel } from '../types';
import { EDUCATION_LEVEL_OPTIONS } from '../types';
export default function EducationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [education, setEducation] = useState<EducationBackgroundResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<UpdateEducationRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const data = await get_education_background(id);
        setEducation(data);
        setForm({
          education_level: data.education_level,
          field_of_study: data.field_of_study,
          school_name: data.school_name,
          grade_level: data.grade_level,
          gpa: data.gpa,
          program: data.program
        });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_education_background(id, form);
      setEducation(updated);
      setToast('Education updated successfully');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="card"><p>Loading...</p></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <h1>Education Background</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="form-group">
          <label className="form-label">Education Level</label>
          <select className="form-select" value={form.education_level || ''}
            onChange={e => setForm({ ...form, education_level: e.target.value as EducationLevel })}>
            {EDUCATION_LEVEL_OPTIONS.map(opt => (
              <option key={opt} value={opt}>{opt.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Field of Study</label>
          <input type="text" className="form-input" value={form.field_of_study || ''}
            onChange={e => setForm({ ...form, field_of_study: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">School Name</label>
          <input type="text" className="form-input" value={form.school_name || ''}
            onChange={e => setForm({ ...form, school_name: e.target.value || null })} />
        </div>
        <div className="form-group">
          <label className="form-label">Grade Level</label>
          <input type="text" className="form-input" value={form.grade_level || ''}
            onChange={e => setForm({ ...form, grade_level: e.target.value || null })} />
        </div>
        <div className="form-group">
          <label className="form-label">GPA</label>
          <input type="number" className="form-input" min="0" max="5" step="0.01" value={form.gpa ?? ''}
            onChange={e => setForm({ ...form, gpa: e.target.value ? Number(e.target.value) : null })} />
        </div>
        <div className="form-group">
          <label className="form-label">Program</label>
          <input type="text" className="form-input" value={form.program || ''}
            onChange={e => setForm({ ...form, program: e.target.value || null })} />
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}