import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_students, list_student_guardians } from '../api-client';
import type { Student, Guardian } from '../types';
export default function GuardiansPage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await list_students({ page_size: 100 });
        setStudents(res.items);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => {
    if (!selectedStudent) { setGuardians([]); return; }
    const load = async () => {
      try {
        const res = await list_student_guardians(selectedStudent);
        setGuardians(res);
      } catch (e) { console.error(e); }
    };
    load();
  }, [selectedStudent]);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Guardians</h1>
          <p className="page-subtitle">View guardians by selecting a student</p>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Select Student</label>
          <select className="select" value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
            <option value="">Select a student...</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
          </select>
        </div>
        {selectedStudent && (
          <button className="btn btn-secondary" onClick={() => navigate(`/students/${selectedStudent}`)} style={{ alignSelf: 'flex-end' }}>
            View Student Details
          </button>
        )}
      </div>
      {!selectedStudent ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👨‍👩‍👧</div>
            <div className="empty-state-title">Select a student</div>
            <p className="empty-state-text">Choose a student to view their guardians</p>
          </div>
        </div>
      ) : guardians.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👨‍👩‍👧</div>
            <div className="empty-state-title">No guardians</div>
            <p className="empty-state-text">This student has no guardians registered</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Relationship</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Primary</th>
                <th>Emergency</th>
              </tr>
            </thead>
            <tbody>
              {guardians.map(g => (
                <tr key={g.id}>
                  <td style={{ fontWeight: 500 }}>{g.first_name} {g.last_name}</td>
                  <td>{g.relationship}</td>
                  <td>{g.phone}</td>
                  <td>{g.email || '—'}</td>
                  <td>{g.is_primary ? <span className="badge badge-blue">Yes</span> : '—'}</td>
                  <td>{g.is_emergency_contact ? <span className="badge badge-red">Yes</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}