import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { export_students, list_grades, list_sections } from '../api-client';
import type { GradeResponse, SectionResponse } from '../types';
import { STUDENT_STATUS_OPTIONS } from '../types';

export default function ExportPage() {
  const navigate = useNavigate();
  const [format, setFormat] = useState<'pdf' | 'excel' | 'csv'>('excel');
  const [gradeLevel, setGradeLevel] = useState('');
  const [section, setSection] = useState('');
  const [status, setStatus] = useState('');
  const [grades, setGrades] = useState<GradeResponse[]>([]);
  const [sections, setSections] = useState<SectionResponse[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [g, s] = await Promise.all([list_grades(), list_sections()]);
      setGrades(g);
      setSections(s);
    };
    load();
  }, []);

  const handleExport = async () => {
    setLoading(true);
    try {
      const blob = await export_students(format, { grade_level: gradeLevel || undefined, section: section || undefined, status: status || undefined });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students.${format === 'excel' ? 'xlsx' : format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Export failed');
    } finally {
      setLoading(false);
    }
  };

  const filteredSections = gradeLevel ? sections.filter(s => grades.find(g => g.name === gradeLevel)?.id === s.grade_id) : sections;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Students</h1>
        <p className="page-subtitle">Download student directory in various formats</p>
      </div>
      <button className="btn btn-secondary" onClick={() => navigate('/students')} style={{ marginBottom: 20 }}>← Back to Students</button>
      <div className="card" style={{ maxWidth: 500 }}>
        <div className="form-group">
          <label className="form-label">Export Format</label>
          <select className="select" value={format} onChange={(e) => setFormat(e.target.value as 'pdf' | 'excel' | 'csv')}>
            <option value="pdf">PDF</option>
            <option value="excel">Excel</option>
            <option value="csv">CSV</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Grade (optional)</label>
          <select className="select" value={gradeLevel} onChange={(e) => { setGradeLevel(e.target.value); setSection(''); }}>
            <option value="">All Grades</option>
            {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Section (optional)</label>
          <select className="select" value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="">All Sections</option>
            {filteredSections.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status (optional)</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/students')}>Cancel</button>
          <button className="btn btn-primary" disabled={loading} onClick={handleExport}>{loading ? 'Exporting...' : 'Export'}</button>
        </div>
      </div>
    </div>
  );
}