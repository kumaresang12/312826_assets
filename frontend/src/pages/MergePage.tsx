import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { merge_duplicate_students } from '../api-client';
import type { DuplicateGroup } from '../types';

export default function MergePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const group = (location.state as { group: DuplicateGroup })?.group;
  const [primary, setPrimary] = useState(group?.students[0]?.id || '');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (!group) {
    return (
      <div className="card">
        <p>No duplicate group selected. <button className="btn btn-primary" onClick={() => navigate('/students/duplicates')}>Go back</button></p>
      </div>
    );
  }

  const handleMerge = async () => {
    if (!primary) return;
    setLoading(true);
    try {
      const mergeIds = group.students.filter(s => s.id !== primary).map(s => s.id);
      await merge_duplicate_students(primary, mergeIds);
      setToast('Records merged successfully');
      setTimeout(() => navigate('/students'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Merge Duplicate Records</h1>
        <p className="page-subtitle">Select the primary record to keep, other records will be merged into it</p>
      </div>
      <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')} style={{ marginBottom: 20 }}>← Back</button>
      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${group.students.length}, 1fr)`, gap: 16 }}>
          {group.students.map((s) => (
            <div key={s.id} onClick={() => setPrimary(s.id)} style={{ padding: 20, background: primary === s.id ? 'var(--color-accent-light)' : 'var(--color-bg-tertiary)', border: `2px solid ${primary === s.id ? 'var(--color-accent)' : 'var(--color-border)'}`, borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'var(--transition-fast)' }}>
              {primary === s.id && <div style={{ marginBottom: 8 }}><span className="pill pill-sent">Primary</span></div>}
              <div style={{ fontWeight: 600, marginBottom: 8 }}>{s.full_name}</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>ID: {s.student_id_number}</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>DOB: {s.date_of_birth}</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 4 }}>Grade: {s.grade_name} - {s.section_name}</div>
              <div style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Email: {s.email || 'N/A'}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students/duplicates')}>Cancel</button>
          <button className="btn btn-primary" disabled={loading} onClick={handleMerge}>{loading ? 'Merging...' : 'Merge Records'}</button>
        </div>
      </div>
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}